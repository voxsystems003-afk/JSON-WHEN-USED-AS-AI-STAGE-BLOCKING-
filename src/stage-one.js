'use strict';

const crypto = require('node:crypto');

const VALIDATOR_VERSION = '0.1.0';
const PATCH_ENGINE_VERSION = 'rfc6902-subset/0.1.0';
const GATES = [
  'Incoming JSON is structurally valid',
  'Actor and prop references resolve',
  'Requested state changes are permitted',
  'The ordered patch applies successfully',
  'The resulting scene passes validation',
  'The result is reproducible'
];

const clone = (v) => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
function canonical(v) {
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map(k => [k, canonical(v[k])]));
  return v;
}
const canonicalJson = (v) => JSON.stringify(canonical(v));
const sha256 = (v) => crypto.createHash('sha256').update(Buffer.isBuffer(v) ? v : (typeof v === 'string' ? v : canonicalJson(v))).digest('hex');
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

function pointerTokens(path) {
  if (path === '') return [];
  if (typeof path !== 'string' || !path.startsWith('/')) throw new Error('Invalid JSON Pointer: ' + path);
  return path.slice(1).split('/').map(token => {
    if (/~(?![01])/.test(token)) throw new Error('Invalid JSON Pointer escape: ' + path);
    return token.replace(/~1/g, '/').replace(/~0/g, '~');
  });
}
function getAt(doc, path) {
  return pointerTokens(path).reduce((node, key) => {
    if (Array.isArray(node)) {
      if (!/^(0|[1-9]\d*)$/.test(key) || Number(key) >= node.length) throw new Error('Array index missing: ' + path);
      return node[Number(key)];
    }
    if (!node || typeof node !== 'object' || !own(node, key)) throw new Error('Path missing: ' + path);
    return node[key];
  }, doc);
}
function parentAt(doc, path) {
  const tokens = pointerTokens(path);
  if (!tokens.length) return { root: true };
  const key = tokens.pop();
  const parentPath = tokens.length ? '/' + tokens.map(x => x.replace(/~/g, '~0').replace(/\//g, '~1')).join('/') : '';
  return { root: false, parent: getAt(doc, parentPath), key };
}
function arrayIndex(key, length, allowEnd) {
  if (key === '-' && allowEnd) return length;
  if (!/^(0|[1-9]\d*)$/.test(key)) throw new Error('Invalid array index: ' + key);
  const n = Number(key);
  if (!Number.isSafeInteger(n) || n < 0 || n > length || (!allowEnd && n === length)) throw new Error('Array index out of bounds: ' + key);
  return n;
}
function addAt(doc, path, value) {
  const t = parentAt(doc, path);
  if (t.root) return clone(value);
  if (Array.isArray(t.parent)) t.parent.splice(arrayIndex(t.key, t.parent.length, true), 0, clone(value));
  else if (t.parent && typeof t.parent === 'object') Object.defineProperty(t.parent, t.key, { value: clone(value), enumerable: true, configurable: true, writable: true });
  else throw new Error('Add parent is not a container: ' + path);
  return doc;
}
function removeAt(doc, path) {
  const t = parentAt(doc, path);
  if (t.root) { const e = new Error('Removing the document root is unsupported'); e.code = 'UNSUPPORTED'; throw e; }
  if (Array.isArray(t.parent)) t.parent.splice(arrayIndex(t.key, t.parent.length, false), 1);
  else if (t.parent && typeof t.parent === 'object' && own(t.parent, t.key)) delete t.parent[t.key];
  else throw new Error('Remove target missing: ' + path);
  return doc;
}
function replaceAt(doc, path, value) {
  getAt(doc, path);
  const t = parentAt(doc, path);
  if (t.root) return clone(value);
  if (Array.isArray(t.parent)) t.parent[arrayIndex(t.key, t.parent.length, false)] = clone(value);
  else Object.defineProperty(t.parent, t.key, { value: clone(value), enumerable: true, configurable: true, writable: true });
  return doc;
}
function applyOne(doc, op) {
  if (!op || typeof op !== 'object' || Array.isArray(op)) throw new Error('Patch operation must be an object');
  if (typeof op.path !== 'string') throw new Error('Patch path must be a string');
  if (op.op === 'add') return addAt(doc, op.path, op.value);
  if (op.op === 'remove') return removeAt(doc, op.path);
  if (op.op === 'replace') return replaceAt(doc, op.path, op.value);
  if (op.op === 'test') {
    if (canonicalJson(getAt(doc, op.path)) !== canonicalJson(op.value)) throw new Error('Test operation failed at ' + op.path);
    return doc;
  }
  if (op.op === 'copy' || op.op === 'move') {
    if (typeof op.from !== 'string') throw new Error(op.op + ' requires a from pointer');
    const value = clone(getAt(doc, op.from));
    if (op.op === 'move') {
      const from = pointerTokens(op.from), to = pointerTokens(op.path);
      if (to.length > from.length && from.every((v, i) => v === to[i])) throw new Error('Cannot move a value into its descendant');
      doc = removeAt(doc, op.from);
    }
    return addAt(doc, op.path, value);
  }
  throw new Error('Unsupported JSON Patch operation: ' + String(op.op));
}
function applyPatch(initial, operations) {
  let candidate = clone(initial);
  for (let i = 0; i < operations.length; i++) {
    try { candidate = applyOne(candidate, operations[i]); }
    catch (e) {
      return {
        verdict: e.code === 'UNSUPPORTED' ? 'UNVERIFIED' : 'FALSE',
        candidate: null,
        failure: { operation_index: i, op: operations[i] && operations[i].op, path: operations[i] && operations[i].path, message: e.message }
      };
    }
  }
  return { verdict: 'TRUE', candidate, failure: null };
}

const ANNOTATIONS = new Set(['$schema', '$id', '$anchor', '$comment', 'title', 'description', 'default', 'examples', 'deprecated', 'readOnly', 'writeOnly']);
const ASSERTIONS = new Set(['$ref', '$defs', 'type', 'required', 'additionalProperties', 'properties', 'items', 'minItems', 'maxItems', 'minLength', 'maxLength', 'pattern', 'enum', 'const', 'minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum', 'oneOf', 'minProperties', 'maxProperties']);
function typeMatches(v, type) {
  switch (type) {
    case 'object': return v !== null && typeof v === 'object' && !Array.isArray(v);
    case 'array': return Array.isArray(v);
    case 'string': return typeof v === 'string';
    case 'number': return typeof v === 'number' && Number.isFinite(v);
    case 'integer': return Number.isInteger(v);
    case 'boolean': return typeof v === 'boolean';
    case 'null': return v === null;
    default: return null;
  }
}
function resolveLocalRef(root, ref) {
  if (typeof ref !== 'string' || !ref.startsWith('#/')) throw new Error('Only local JSON Schema references are supported: ' + ref);
  return getAt(root, ref.slice(1));
}
function validateAgainstSchema(value, schema, rootSchema = schema, location = '$') {
  const errors = [], unsupported = [];
  if (typeof schema === 'boolean') {
    if (schema === false) errors.push(location + ' is rejected by a false schema');
    return { verdict: errors.length ? 'FALSE' : 'TRUE', errors, unsupported };
  }
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
    return { verdict: 'UNVERIFIED', errors, unsupported: ['Schema missing or not an object at ' + location] };
  }
  for (const key of Object.keys(schema)) if (!ANNOTATIONS.has(key) && !ASSERTIONS.has(key)) unsupported.push('Unsupported JSON Schema keyword: ' + key + ' at ' + location);
  if (schema.$ref !== undefined) {
    try {
      const r = validateAgainstSchema(value, resolveLocalRef(rootSchema, schema.$ref), rootSchema, location);
      errors.push(...r.errors); unsupported.push(...r.unsupported);
    } catch (e) { unsupported.push(e.message); }
  }
  if (schema.type !== undefined) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    const matches = types.map(t => typeMatches(value, t));
    if (matches.some(x => x === null)) unsupported.push('Unsupported schema type at ' + location);
    else if (!matches.some(Boolean)) errors.push(location + ' must be ' + types.join(' or '));
  }
  if (schema.const !== undefined && canonicalJson(value) !== canonicalJson(schema.const)) errors.push(location + ' does not match const');
  if (Array.isArray(schema.enum) && !schema.enum.some(x => canonicalJson(x) === canonicalJson(value))) errors.push(location + ' is not in enum');
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    if (Array.isArray(schema.required)) for (const k of schema.required) if (!own(value, k)) errors.push(location + '.' + k + ' is required');
    if (schema.minProperties !== undefined && Object.keys(value).length < schema.minProperties) errors.push(location + ' has too few properties');
    if (schema.maxProperties !== undefined && Object.keys(value).length > schema.maxProperties) errors.push(location + ' has too many properties');
    for (const [k, v] of Object.entries(value)) {
      if (schema.properties && own(schema.properties, k)) {
        const r = validateAgainstSchema(v, schema.properties[k], rootSchema, location + '.' + k);
        errors.push(...r.errors); unsupported.push(...r.unsupported);
      } else if (schema.additionalProperties === false) errors.push(location + '.' + k + ' is not allowed');
      else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') {
        const r = validateAgainstSchema(v, schema.additionalProperties, rootSchema, location + '.' + k);
        errors.push(...r.errors); unsupported.push(...r.unsupported);
      }
    }
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) errors.push(location + ' has fewer than minItems');
    if (schema.maxItems !== undefined && value.length > schema.maxItems) errors.push(location + ' has more than maxItems');
    if (schema.items !== undefined) value.forEach((v, i) => {
      const r = validateAgainstSchema(v, schema.items, rootSchema, location + '[' + i + ']');
      errors.push(...r.errors); unsupported.push(...r.unsupported);
    });
  }
  if (typeof value === 'string') {
    const n = Array.from(value).length;
    if (schema.minLength !== undefined && n < schema.minLength) errors.push(location + ' is shorter than minLength');
    if (schema.maxLength !== undefined && n > schema.maxLength) errors.push(location + ' is longer than maxLength');
    if (schema.pattern !== undefined) {
      try { if (!new RegExp(schema.pattern).test(value)) errors.push(location + ' does not match pattern'); }
      catch (e) { unsupported.push('Invalid schema pattern: ' + e.message); }
    }
  }
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push(location + ' is below minimum');
    if (schema.maximum !== undefined && value > schema.maximum) errors.push(location + ' is above maximum');
    if (schema.exclusiveMinimum !== undefined && value <= schema.exclusiveMinimum) errors.push(location + ' is not above exclusiveMinimum');
    if (schema.exclusiveMaximum !== undefined && value >= schema.exclusiveMaximum) errors.push(location + ' is not below exclusiveMaximum');
  }
  if (Array.isArray(schema.oneOf)) {
    const branches = schema.oneOf.map((s, i) => validateAgainstSchema(value, s, rootSchema, location + '<oneOf:' + i + '>'));
    const count = branches.filter(b => b.verdict === 'TRUE').length;
    const indeterminate = branches.some(b => b.verdict === 'UNVERIFIED');
    if (count > 1) errors.push(location + ' matches more than one oneOf branch');
    else if (count === 0 && !indeterminate) errors.push(location + ' matches no oneOf branch');
    else if (indeterminate) unsupported.push(location + ' oneOf uniqueness cannot be established');
  }
  return { verdict: errors.length ? 'FALSE' : unsupported.length ? 'UNVERIFIED' : 'TRUE', errors, unsupported };
}

function checkReferences(state, catalogue) {
  const errors = [], unknown = [], actors = new Map(), props = new Map();
  for (const actor of state.actors) {
    if (actors.has(actor.actor_id)) errors.push('Duplicate actor_id: ' + actor.actor_id);
    actors.set(actor.actor_id, actor);
  }
  for (const prop of state.key_props) {
    if (props.has(prop.prop_id)) errors.push('Duplicate prop_id: ' + prop.prop_id);
    props.set(prop.prop_id, prop);
  }
  for (const actor of state.actors) if (actor.held_item_ref !== undefined) {
    const prop = props.get(actor.held_item_ref);
    if (!prop) errors.push('Actor ' + actor.actor_id + ' references missing prop ' + actor.held_item_ref);
    else if (prop.parent_actor !== actor.actor_id) errors.push('Actor/prop references disagree for ' + actor.actor_id + ' and ' + prop.prop_id);
  }
  for (const prop of state.key_props) {
    const actor = actors.get(prop.parent_actor);
    if (!actor) errors.push('Prop ' + prop.prop_id + ' references missing actor ' + prop.parent_actor);
    else if (actor.held_item_ref !== prop.prop_id) errors.push('Prop ' + prop.prop_id + ' is not reciprocally held by ' + actor.actor_id);
    if (prop.transform_space === 'parent_relative') {
      if (!catalogue || typeof catalogue.catalog_id !== 'string' || typeof catalogue.version !== 'string' || !catalogue.actors) unknown.push('A versioned actor-capabilities catalogue is required');
      else {
        const entry = catalogue.actors[prop.parent_actor];
        if (!entry || !Array.isArray(entry.attachment_points)) unknown.push('Attachment-point catalogue entry missing for ' + prop.parent_actor);
        else if (!entry.attachment_points.includes(prop.attachment_point)) errors.push('Actor ' + prop.parent_actor + ' has no attachment point ' + prop.attachment_point);
      }
    }
  }
  return { verdict: errors.length ? 'FALSE' : unknown.length ? 'UNVERIFIED' : 'TRUE', errors, unknown };
}

function checkPolicy(policy, initial, ops) {
  if (!policy || typeof policy.policy_id !== 'string' || typeof policy.version !== 'string' || !Array.isArray(policy.rules)) return { verdict: 'UNVERIFIED', errors: [], unknown: ['A versioned transition policy with rules is required'] };
  if (!['initial_state', 'ordered_state'].includes(policy.preconditions_scope)) return { verdict: 'UNVERIFIED', errors: [], unknown: ['preconditions_scope must be initial_state or ordered_state'] };
  const errors = [], unknown = [];
  let preflight = clone(initial), preflightReady = true;
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i];
    const found = policy.rules.filter(r => r && r.op === op.op && r.path === op.path && (r.index === undefined || r.index === i));
    if (found.length !== 1) return { verdict: 'UNVERIFIED', errors, unknown: unknown.concat(found.length ? ['Ambiguous transition policy rules at operation ' + i] : ['No transition policy rule for operation ' + i]) };
    const rule = found[0];
    if (rule.decision === 'deny') errors.push('Policy denied operation ' + i);
    else if (rule.decision !== 'allow') unknown.push('Unrecognized policy decision at operation ' + i);
    if (rule.requires !== undefined) {
      if (!Array.isArray(rule.requires)) unknown.push('Malformed policy preconditions at operation ' + i);
      else {
        const conditionState = policy.preconditions_scope === 'ordered_state' ? preflight : initial;
        if (policy.preconditions_scope === 'ordered_state' && !preflightReady) unknown.push('Earlier preflight operation failed before operation ' + i);
        else for (const req of rule.requires) {
          try { if (!req || typeof req.path !== 'string' || !own(req, 'equals') || canonicalJson(getAt(conditionState, req.path)) !== canonicalJson(req.equals)) errors.push('Policy precondition failed at operation ' + i); }
          catch { errors.push('Policy precondition path is not satisfied at operation ' + i); }
        }
      }
    }
    if (policy.preconditions_scope === 'ordered_state' && preflightReady) {
      try { preflight = applyOne(preflight, op); } catch { preflightReady = false; }
    }
  }
  return { verdict: errors.length ? 'FALSE' : unknown.length ? 'UNVERIFIED' : 'TRUE', errors, unknown };
}

function parseRaw(raw, label) {
  if (typeof raw !== 'string') return { verdict: 'UNVERIFIED', reason: label + ' must be raw JSON text' };
  try { return { verdict: 'TRUE', value: JSON.parse(raw) }; }
  catch (e) { return { verdict: 'FALSE', reason: label + ' is invalid JSON: ' + e.message }; }
}
function report(gates, n, verdict, evidence = {}) { gates.push({ gate: n, name: GATES[n - 1], verdict, ...evidence }); }
function markLater(gates, from, reason) { for (let i = from; i <= 6; i++) report(gates, i, 'UNVERIFIED', { reason }); }

function firstFive(input, schemas) {
  const gates = [];
  const initial = parseRaw(input.initial_state_json, 'initial_state_json');
  const patch = parseRaw(input.patch_json, 'patch_json');
  if (initial.verdict === 'FALSE' || patch.verdict === 'FALSE') {
    report(gates, 1, 'FALSE', { errors: [initial.reason, patch.reason].filter(Boolean) });
    markLater(gates, 2, 'Stopped because Gate 1 returned FALSE');
    return { gates, candidate: null };
  }
  if (initial.verdict !== 'TRUE' || patch.verdict !== 'TRUE' || !schemas || !schemas.sceneStateSchema || !schemas.patchSchema) {
    report(gates, 1, 'UNVERIFIED', { reason: 'Raw JSON and both applicable schemas are required' });
    markLater(gates, 2, 'Stopped because Gate 1 returned UNVERIFIED');
    return { gates, candidate: null };
  }
  const a = validateAgainstSchema(initial.value, schemas.sceneStateSchema);
  const b = validateAgainstSchema(patch.value, schemas.patchSchema);
  const schemaErrors = [...a.errors, ...b.errors], schemaUnknown = [...a.unsupported, ...b.unsupported];
  const gate1 = schemaErrors.length ? 'FALSE' : schemaUnknown.length ? 'UNVERIFIED' : 'TRUE';
  report(gates, 1, gate1, { errors: schemaErrors, unverified_reasons: schemaUnknown, scene_state_schema_sha256: sha256(schemas.sceneStateSchema), patch_schema_sha256: sha256(schemas.patchSchema) });
  if (gate1 !== 'TRUE') { markLater(gates, 2, 'Stopped because Gate 1 returned ' + gate1); return { gates, candidate: null }; }

  const refs = checkReferences(initial.value, input.actor_capabilities);
  report(gates, 2, refs.verdict, { errors: refs.errors, unverified_reasons: refs.unknown, actor_count: initial.value.actors.length, prop_count: initial.value.key_props.length });
  if (refs.verdict !== 'TRUE') { markLater(gates, 3, 'Stopped because Gate 2 returned ' + refs.verdict); return { gates, candidate: null }; }

  const policy = checkPolicy(input.transition_policy, initial.value, patch.value);
  report(gates, 3, policy.verdict, { policy_id: input.transition_policy && input.transition_policy.policy_id, policy_version: input.transition_policy && input.transition_policy.version, errors: policy.errors, unverified_reasons: policy.unknown });
  if (policy.verdict !== 'TRUE') { markLater(gates, 4, 'Stopped because Gate 3 returned ' + policy.verdict); return { gates, candidate: null }; }

  const applied = applyPatch(initial.value, patch.value);
  report(gates, 4, applied.verdict, { operation_count: patch.value.length, operation_order_preserved: true, failure: applied.failure });
  if (applied.verdict !== 'TRUE') { markLater(gates, 5, 'Stopped because Gate 4 returned ' + applied.verdict + '; no partial candidate is published'); return { gates, candidate: null }; }

  const finalSchema = validateAgainstSchema(applied.candidate, schemas.sceneStateSchema);
  const finalRefs = checkReferences(applied.candidate, input.actor_capabilities);
  const errors = [...finalSchema.errors, ...finalRefs.errors], unknown = [...finalSchema.unsupported, ...finalRefs.unknown];
  const gate5 = errors.length ? 'FALSE' : unknown.length ? 'UNVERIFIED' : 'TRUE';
  report(gates, 5, gate5, { errors, unverified_reasons: unknown, candidate_state_sha256: sha256(applied.candidate) });
  if (gate5 !== 'TRUE') { markLater(gates, 6, 'Stopped because Gate 5 returned ' + gate5); return { gates, candidate: null }; }
  return { gates, candidate: applied.candidate };
}
function runStageOne(input, schemas) {
  const first = firstFive(input, schemas);
  if (first.gates.length !== 5 || first.gates.some(g => g.verdict !== 'TRUE')) {
    return { contract: 'THE_ORDER', validator_version: VALIDATOR_VERSION, verdict: first.gates.some(g => g.verdict === 'FALSE') ? 'FALSE' : 'UNVERIFIED', gates: first.gates, candidate_state: null, reproducibility: null };
  }
  const replay = firstFive(clone(input), clone(schemas));
  const gatesMatch = canonicalJson(first.gates) === canonicalJson(replay.gates);
  const candidateMatch = canonicalJson(first.candidate) === canonicalJson(replay.candidate);
  const parentRelative = first.candidate.key_props.some(p => p.transform_space === 'parent_relative');
  const policyPinned = Boolean(input.transition_policy && input.transition_policy.policy_id && input.transition_policy.version);
  const cataloguePinned = !parentRelative || Boolean(input.actor_capabilities && input.actor_capabilities.catalog_id && input.actor_capabilities.version);
  const reproducibility = {
    inputs_sha256: sha256({ initial_state_json: input.initial_state_json, patch_json: input.patch_json, scene_state_schema: schemas.sceneStateSchema, patch_schema: schemas.patchSchema, transition_policy: input.transition_policy, actor_capabilities: input.actor_capabilities }),
    candidate_state_sha256: sha256(first.candidate),
    validator_version: VALIDATOR_VERSION,
    validator_source_sha256: sha256(require('node:fs').readFileSync(__filename)),
    json_patch_engine_version: PATCH_ENGINE_VERSION,
    node_version: process.version,
    platform: process.platform,
    architecture: process.arch,
    scene_state_schema_sha256: sha256(schemas.sceneStateSchema),
    patch_schema_sha256: sha256(schemas.patchSchema),
    transition_policy_version: input.transition_policy && input.transition_policy.version,
    actor_capability_catalog_version: input.actor_capabilities && input.actor_capabilities.version,
    canonicalization: 'UTF-8 JSON; recursively sorted object keys; array order preserved',
    replay_gate_records_identical: gatesMatch,
    replay_candidate_identical: candidateMatch,
    scope: 'Two isolated replays in this Node.js process; cross-host reproducibility is not claimed'
  };
  const gate6 = gatesMatch && candidateMatch && policyPinned && cataloguePinned ? 'TRUE' : 'UNVERIFIED';
  const gates = [...first.gates, { gate: 6, name: GATES[5], verdict: gate6, reproducibility }];
  return { contract: 'THE_ORDER', validator_version: VALIDATOR_VERSION, verdict: gates.every(g => g.verdict === 'TRUE') ? 'TRUE' : 'UNVERIFIED', gates, candidate_state: gate6 === 'TRUE' ? first.candidate : null, reproducibility };
}

module.exports = { VALIDATOR_VERSION, PATCH_ENGINE_VERSION, canonicalJson, sha256, validateAgainstSchema, applyPatch, runStageOne };
