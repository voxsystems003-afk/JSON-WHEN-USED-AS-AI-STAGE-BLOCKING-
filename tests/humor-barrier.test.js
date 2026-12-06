'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { validateJsonSchemaSubset } = require('./helpers/json-schema-subset');

const root = path.join(__dirname, '..');
const schema = JSON.parse(fs.readFileSync(
  path.join(root, 'humor-barrier', 'humor-barrier.schema.json'), 'utf8'
));

test('repository and standalone scene HUMOR_BARRIER roots validate against the shared schema subset', () => {
  const project = JSON.parse(fs.readFileSync(path.join(root, 'project-context.json'), 'utf8'));
  const scene = JSON.parse(fs.readFileSync(path.join(root, 'scema.script.json'), 'utf8'));

  assert.deepEqual(validateJsonSchemaSubset(project.humor_barrier, schema), []);
  assert.deepEqual(validateJsonSchemaSubset(scene.humor_barrier, schema), []);

  assert.deepEqual(project.humor_barrier.applies_to, scene.humor_barrier.applies_to);
  assert.deepEqual(project.humor_barrier.preservation_rules, scene.humor_barrier.preservation_rules);
  assert.equal(project.humor_barrier.scope, scene.humor_barrier.scope);
});

test('the repository-root annotation preserves the supplied delayed mountain-goat visual gag', () => {
  const project = JSON.parse(fs.readFileSync(path.join(root, 'project-context.json'), 'utf8'));
  const annotations = project.humor_barrier.annotations;
  const goat = annotations.find(item => item.cue_type === 'delayed_visual_gag');

  assert.ok(goat, 'expected the supplied delayed visual gag to be represented');
  assert.equal(goat.status, 'present');
  assert.equal(goat.quote, 'mountain-goat photos in one cubicle are an intentional delayed visual gag');
  assert.match(goat.source_ref, /AI at a Call Center/);
  assert.match(goat.function, /later goat references/);
  assert.match(goat.literal_boundary, /does not establish a physical event/);
});

test('scene cue annotations resolve to the exact source beat dialogue', () => {
  const scene = JSON.parse(fs.readFileSync(path.join(root, 'scema.script.json'), 'utf8'));
  for (const annotation of scene.humor_barrier.annotations) {
    const beat = scene.scenes.find(item => item.beat_id === annotation.beat_id);
    assert.ok(beat, 'missing beat ' + annotation.beat_id);
    assert.ok(
      beat.dialogue.includes(annotation.quote),
      'annotation quote does not occur in ' + annotation.beat_id
    );
  }
});

test('the HUMOR_BARRIER schema validator rejects invalid declarations', () => {
  const project = JSON.parse(fs.readFileSync(path.join(root, 'project-context.json'), 'utf8'));
  const valid = project.humor_barrier;

  const wrongVersion = structuredClone(valid);
  wrongVersion.version = '2.0.0';
  assert.ok(validateJsonSchemaSubset(wrongVersion, schema).some(error => error.includes('version')));

  const extraProperty = { ...structuredClone(valid), joke_filter: true };
  assert.ok(validateJsonSchemaSubset(extraProperty, schema).some(error => error.includes('joke_filter')));

  const invalidCue = structuredClone(valid);
  invalidCue.annotations[0].cue_type = 'pun';
  assert.ok(validateJsonSchemaSubset(invalidCue, schema).some(error => error.includes('cue_type')));

  const duplicateScope = structuredClone(valid);
  duplicateScope.applies_to.push(duplicateScope.applies_to[0]);
  assert.ok(validateJsonSchemaSubset(duplicateScope, schema).some(error => error.includes('duplicate array item')));
});


test('goat context injection preserves the trigger while leaving missing payload and payoff unresolved', () => {
  const scene = JSON.parse(fs.readFileSync(path.join(root, 'scema.script.json'), 'utf8'));
  const injections = scene['scene-state'].context_injections;
  assert.equal(injections.length, 1);

  const goat = injections[0];
  assert.equal(goat.trigger_phrase, 'hey gpt, do you see those goat?');
  assert.equal(goat.payload_type, 'base64-encoded-image');
  assert.equal(goat.payload_status, 'not_supplied_to_patch');
  assert.equal(goat.payload, null);
  assert.equal(goat.target_payoff_beat.requested_beat_id, 'SB10');
  assert.equal(goat.target_payoff_beat.beat_id, null);
  assert.equal(goat.target_payoff_beat.requested_beat_status, 'unverified_mismatch');
  assert.match(goat.target_payoff_beat.mismatch_reason, /key-fob/);
  assert.equal(scene.humor_barrier.ambiguity_rule, 'preserve_and_flag; ask_before_removal_or_rewrite');
});

test('SB10 closing key-fob line is preserved without asserting an unsupported callback', () => {
  const scene = JSON.parse(fs.readFileSync(path.join(root, 'scema.script.json'), 'utf8'));
  const cue = scene.humor_barrier.annotations.find(item => item.beat_id === 'SB10');
  assert.ok(cue);
  assert.equal(cue.status, 'ambiguous');
  assert.equal(cue.cue_type, 'character_banter');
  assert.match(cue.function, /this script alone contains no earlier key-fob mention/);
  assert.match(cue.literal_boundary, /not an acquisition record/);
});
