'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { applyPatch, runStageOne } = require('../src/stage-one');

const root = path.resolve(__dirname, '..');
const schemas = {
  sceneStateSchema: JSON.parse(fs.readFileSync(path.join(root, 'scene-state/scene-state.schema.json'), 'utf8')),
  patchSchema: JSON.parse(fs.readFileSync(path.join(root, 'scene-state/json-patch.schema.json'), 'utf8'))
};
const fixture = JSON.parse(fs.readFileSync(path.join(root, 'examples/stage-one/valid-attachment.json'), 'utf8'));
const input = () => structuredClone(fixture);
const verdicts = (result) => result.gates.map((gate) => gate.verdict);

test('six gates pass on the versioned toaster-attachment example', () => {
  const result = runStageOne(input(), schemas);
  assert.equal(result.verdict, 'TRUE');
  assert.deepEqual(verdicts(result), ['TRUE', 'TRUE', 'TRUE', 'TRUE', 'TRUE', 'TRUE']);
  assert.equal(result.candidate_state.actors[0].held_item_ref, 'prop_toaster');
  assert.equal(result.candidate_state.key_props[0].parent_actor, 'actor_tracked_loader');
  assert.match(result.reproducibility.candidate_state_sha256, /^[a-f0-9]{64}$/);
});

test('operation order is preserved: replace-then-test passes, test-then-replace fails', () => {
  const initial = { count: 1 };
  const forward = applyPatch(initial, [
    { op: 'replace', path: '/count', value: 2 },
    { op: 'test', path: '/count', value: 2 }
  ]);
  const reverse = applyPatch(initial, [
    { op: 'test', path: '/count', value: 2 },
    { op: 'replace', path: '/count', value: 2 }
  ]);
  assert.equal(forward.verdict, 'TRUE');
  assert.equal(forward.candidate.count, 2);
  assert.equal(reverse.verdict, 'FALSE');
  assert.equal(reverse.failure.operation_index, 0);
  assert.equal(reverse.candidate, null);
});

test('missing transition policy stops at Gate 3 as UNVERIFIED', () => {
  const data = input();
  delete data.transition_policy;
  const result = runStageOne(data, schemas);
  assert.equal(result.verdict, 'UNVERIFIED');
  assert.deepEqual(verdicts(result), ['TRUE', 'TRUE', 'UNVERIFIED', 'UNVERIFIED', 'UNVERIFIED', 'UNVERIFIED']);
});

test('explicit policy denial returns FALSE at Gate 3', () => {
  const data = input();
  data.transition_policy.rules[0].decision = 'deny';
  const result = runStageOne(data, schemas);
  assert.equal(result.verdict, 'FALSE');
  assert.deepEqual(verdicts(result), ['TRUE', 'TRUE', 'FALSE', 'UNVERIFIED', 'UNVERIFIED', 'UNVERIFIED']);
});

test('an unresolved initial held-item reference stops at Gate 2', () => {
  const data = input();
  const state = JSON.parse(data.initial_state_json);
  state.actors[0].held_item_ref = 'prop_missing';
  data.initial_state_json = JSON.stringify(state);
  const result = runStageOne(data, schemas);
  assert.equal(result.verdict, 'FALSE');
  assert.deepEqual(verdicts(result), ['TRUE', 'FALSE', 'UNVERIFIED', 'UNVERIFIED', 'UNVERIFIED', 'UNVERIFIED']);
});

test('a duplicate actor identifier is rejected at Gate 2', () => {
  const data = input();
  const state = JSON.parse(data.initial_state_json);
  state.actors.push({ actor_id: 'actor_tracked_loader' });
  data.initial_state_json = JSON.stringify(state);
  const result = runStageOne(data, schemas);
  assert.equal(result.gates[1].verdict, 'FALSE');
  assert.match(result.gates[1].errors.join(' '), /Duplicate actor_id/);
});

test('missing attachment catalogue evidence returns UNVERIFIED at Gate 5', () => {
  const data = input();
  delete data.actor_capabilities;
  const result = runStageOne(data, schemas);
  assert.deepEqual(verdicts(result), ['TRUE', 'TRUE', 'TRUE', 'TRUE', 'UNVERIFIED', 'UNVERIFIED']);
});

test('an unknown schema assertion never silently passes Gate 1', () => {
  const modified = structuredClone(schemas);
  modified.sceneStateSchema.unevaluatedProperties = false;
  const result = runStageOne(input(), modified);
  assert.equal(result.gates[0].verdict, 'UNVERIFIED');
  assert.match(result.gates[0].unverified_reasons.join(' '), /unevaluatedProperties/);
});

test('invalid raw JSON returns FALSE at Gate 1 and stops progression', () => {
  const data = input();
  data.patch_json = '[not-json]';
  const result = runStageOne(data, schemas);
  assert.equal(result.verdict, 'FALSE');
  assert.deepEqual(verdicts(result), ['FALSE', 'UNVERIFIED', 'UNVERIFIED', 'UNVERIFIED', 'UNVERIFIED', 'UNVERIFIED']);
});

test('a patch may apply but still fail final-scene validation at Gate 5', () => {
  const data = input();
  data.patch_json = JSON.stringify([{ op: 'remove', path: '/actors/0/actor_id' }]);
  data.transition_policy.rules = [{ op: 'remove', path: '/actors/0/actor_id', index: 0, decision: 'allow' }];
  const result = runStageOne(data, schemas);
  assert.deepEqual(verdicts(result), ['TRUE', 'TRUE', 'TRUE', 'TRUE', 'FALSE', 'UNVERIFIED']);
  assert.equal(result.candidate_state, null);
});

test('patch application reports first failed operation without publishing partial state', () => {
  const result = applyPatch({ count: 1 }, [
    { op: 'replace', path: '/count', value: 2 },
    { op: 'test', path: '/count', value: 3 },
    { op: 'replace', path: '/count', value: 4 }
  ]);
  assert.equal(result.verdict, 'FALSE');
  assert.equal(result.failure.operation_index, 1);
  assert.equal(result.candidate, null);
});

test('copy and move use JSON Pointer paths and retain array order', () => {
  const copied = applyPatch({ list: [{ id: 'a' }], copy: null }, [
    { op: 'copy', from: '/list/0', path: '/copy' }
  ]);
  assert.equal(copied.verdict, 'TRUE');
  assert.deepEqual(copied.candidate.copy, { id: 'a' });
  const moved = applyPatch({ list: ['a', 'b', 'c'] }, [
    { op: 'move', from: '/list/0', path: '/list/2' }
  ]);
  assert.equal(moved.verdict, 'TRUE');
  assert.deepEqual(moved.candidate.list, ['b', 'c', 'a']);
});

test('JSON Pointer escapes object keys correctly', () => {
  const result = applyPatch({ 'a/b': { '~key': 1 } }, [
    { op: 'replace', path: '/a~1b/~0key', value: 2 }
  ]);
  assert.equal(result.verdict, 'TRUE');
  assert.equal(result.candidate['a/b']['~key'], 2);
});
