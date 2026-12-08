# THE ORDER

## Governing rule

**The order is part of the data contract.**

Validation is not a bag of independent checks. It is a sequence of gates. Each gate may run only after the preceding gate has returned `TRUE`. A later success cannot repair, excuse, or conceal an earlier failure.

The six gates below are the canonical Stage One sequence. Keep their order and meaning intact.

## The six gates

### 1. Incoming JSON is structurally valid

Parse the exact incoming bytes as JSON, then validate the resulting document against the schema selected for that document type and schema version.

This gate answers: **Is the incoming JSON structurally valid?**

- Invalid JSON syntax: `FALSE`.
- A schema violation: `FALSE`.
- Missing or ambiguous schema selection: `UNVERIFIED`.
- A successful parse and applicable schema validation: `TRUE`.

Do not inspect or mutate scene state before this gate passes.

### 2. Actor and prop references resolve

Check the references in the validated initial scene state:

- actor identifiers are present and unique;
- prop identifiers are present and unique;
- every prop parent reference resolves to an actor;
- every actor-held-item reference resolves to a prop;
- reciprocal references agree where the contract requires them.

Check attachment-point existence against the applicable actor capability or attachment-point definition. A string that merely looks like an identifier is not proof that the referenced entity exists.

This gate answers: **Are all actor and prop references valid?**

A reference rule or authoritative lookup that is not available produces `UNVERIFIED`, not an assumed pass.

### 3. Requested state changes are permitted

Evaluate the requested transition against an explicit transition policy and the validated initial state.

Permission is distinct from structural validity. A patch can be perfectly valid JSON and still request an unauthorized, unsupported, or impossible state change.

Evaluate multiple requested operations in their supplied order when permission depends on the state created by an earlier operation. Use an isolated preflight representation; do not mutate authoritative scene state during this gate.

This gate answers: **Are the requested state changes permitted?**

If no transition policy defines the requested change, return `UNVERIFIED`. Do not infer permission from a schema accepting the shape of the data.

### 4. The ordered patch applies successfully

Apply the JSON Patch operations to an isolated copy of the initial scene state, **one operation at a time, in the exact array order supplied**.

- Do not sort, group, parallelize, or otherwise reorder operations.
- Stop at the first failed operation.
- Record the operation index, path, operation type, and failure.
- Do not publish a partially modified document as authoritative scene state.

This gate answers: **Can the ordered patch be applied successfully?**

The order of operations is semantically significant. Two individually valid operations do not imply that either ordering will succeed or produce the same result.

### 5. The resulting scene passes validation

Validate the complete candidate result after every patch operation has succeeded.

Run the applicable scene-state schema checks again, then run application-level invariants that schemas cannot establish, including uniqueness, cross-record references, attachment-point validity, and permitted final relationships.

This gate answers: **Does the resulting scene pass validation?**

Do not treat successful patch application as proof that the resulting scene is valid.

### 6. The result is reproducible

Re-run the same ordered patch from the same initial state in an isolated run and compare the result with the first successful candidate.

The reproducibility record must pin or record all inputs that can affect the outcome, including:

- exact initial-state content;
- exact ordered patch content;
- schema and schema version;
- validator implementation/version;
- transition-policy version;
- JSON Patch implementation/version;
- relevant external reference or capability data;
- canonicalization and comparison rules.

Compare canonical resulting JSON and its digest. If the execution environment or a material dependency is unspecified, reproducibility is `UNVERIFIED`.

This gate answers: **Can the result be reproduced from the same initial state and patch?**

The initial state and patch are necessary inputs, but they are not sufficient for a reproducibility claim when policy, schemas, external references, or runtime implementations can change.

## Verdict protocol

Every gate returns exactly one verdict:

- `TRUE` — the gate was executed and its required condition was demonstrated.
- `FALSE` — the gate was executed and its required condition was disproved.
- `UNVERIFIED` — the gate could not be established from the available rules, inputs, or execution evidence.

**Only `TRUE` advances the sequence.**

On `FALSE`, stop. On `UNVERIFIED`, stop. Mark every downstream gate `UNVERIFIED` because it was not reached; do not pretend those checks failed or passed.

The overall result is:

- `TRUE` only when all six gates are `TRUE`;
- `FALSE` when at least one executed gate is `FALSE`;
- otherwise `UNVERIFIED`.

Keep the per-gate verdicts, evidence, and stop reason. A single overall label without the ordered gate record is insufficient.

## Demonstrating that order matters

Use an explicit order-sensitive test, not only a test that counts how many checks ran.

Initial state:

```json
{ "count": 1 }
```

Ordered patch A:

```json
[
  { "op": "replace", "path": "/count", "value": 2 },
  { "op": "test", "path": "/count", "value": 2 }
]
```

The replacement happens first, so the test sees `2` and succeeds.

Reversed patch B:

```json
[
  { "op": "test", "path": "/count", "value": 2 },
  { "op": "replace", "path": "/count", "value": 2 }
]
```

The test happens first, sees `1`, and fails. The later replacement is never reached.

This pair is a regression test for sequence preservation: same initial document, same two operations, different order, different result.

## Executable implementation and evidence boundary

The Stage One runner is in `src/stage-one.js`. Run it from the repository root with:

```sh
npm test
npm run validate:stage-one
```

The checked-in example is `examples/stage-one/valid-attachment.json`. It supplies a versioned transition policy and a versioned actor-capability catalogue for the example actor. Against the checked-in scene-state and JSON Patch schemas, the example is expected to return six `TRUE` gate records.

The implementation:

- parses the exact raw JSON strings supplied for the initial state and patch;
- validates them against the supplied schemas, including local JSON Schema references and the keyword subset used by the current repository schemas;
- checks unique actor/prop IDs and reciprocal parent/held-item references;
- checks parent-relative attachment points only against a supplied, versioned actor-capability catalogue;
- requires an explicit, versioned transition policy for each patch operation;
- applies JSON Patch operations one at a time in the supplied array order and stops at the first failure;
- validates the complete candidate state again before exposing it;
- replays the same inputs in a second isolated copy and compares gate records and candidate content.

### Implementation limits

This is a bounded first implementation, not a complete Draft 2020-12 JSON Schema validator or a claim of full RFC 6902 conformance. Unsupported schema assertion keywords return `UNVERIFIED`. The patch runner implements `add`, `remove`, `replace`, `move`, `copy`, and `test`; removing the document root is unsupported and returns `UNVERIFIED`.

Gate 6 proves repeatability only for two isolated executions in the same Node.js process and records runtime/platform details. It does not establish cross-host or future-environment reproducibility. A `TRUE` result means the supplied schemas, policy, capability catalogue, patch, and this validator agreed for that execution. It does not authenticate a user, verify ownership of a YouTube/GitHub account, confirm external website content, establish historical events, or prove that an AI model followed a stage direction.

The toaster example is a test fixture, not a claim that a toaster was recovered in a live scene. Its `TRUE` result is conditional on the explicit example policy and catalogue contained in the fixture.

## Change-control rule

Any future implementation, optimization, or parallelization must preserve the externally observable order and the same gate semantics. An implementation may optimize internal work only when it can demonstrate that doing so cannot change a gate verdict, patch result, failure location, or reproducibility result.

When in doubt, preserve the supplied order and report the uncertainty.
