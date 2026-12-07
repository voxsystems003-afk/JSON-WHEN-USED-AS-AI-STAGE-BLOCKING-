# Repository map

This is a flat, human- and agent-readable index of the repository. It links directly to files rather than requiring directory-tree navigation.

## Project entry points

- [README.md](README.md) — project overview and stage-blocking concept.
- [llms.txt](llms.txt) — concise guide and prioritized document links.
- [SCENE_LAYOUT.yaml](SCENE_LAYOUT.yaml) — literal cabinet and stage layout.
- [scema.script.json](scema.script.json) — example scene script.
- [post-stage-runtime.schema.json](post-stage-runtime.schema.json) — post-stage runtime envelope.

## Global interpretation layer

- [project-context.json](project-context.json) — canonical repository-root HUMOR_BARRIER declaration, including the delayed mountain-goat visual-gag intent.
- [tests/humor-barrier.test.js](tests/humor-barrier.test.js) — validates project and standalone declarations against the HUMOR_BARRIER schema subset and checks source cue references.
- [project-context.json](project-context.json) — canonical repository-root HUMOR_BARRIER declaration, including the delayed mountain-goat visual-gag intent.
- [tests/humor-barrier.test.js](tests/humor-barrier.test.js) — validates project and standalone declarations against the HUMOR_BARRIER schema subset and checks source cue references.
- [HUMOR_BARRIER.md](HUMOR_BARRIER.md) — global, inherited humor-preservation contract.
- [humor-barrier/humor-barrier.schema.json](humor-barrier/humor-barrier.schema.json) — validates the shared barrier object.
- [scema.script.json](scema.script.json) — demonstrates the root container and beat-level cue references.

## Scene-state and transition layer

- [scene-state/README.md](scene-state/README.md) — separates stage definition, scene state, and state transitions; documents validation boundaries and fixture status.
- [scene-state/scene-state.schema.json](scene-state/scene-state.schema.json) — structural schema for actors and key props.
- [scene-state/json-patch.schema.json](scene-state/json-patch.schema.json) — schema for JSON Patch operations.
- [scene-state/examples/attach-toaster-to-tracked-loader.patch.json](scene-state/examples/attach-toaster-to-tracked-loader.patch.json) — toaster attachment **test fixture**, not proof that the recovery event occurred.

## Other repository files

- [LICENSE](LICENSE) — repository license.
- [SECURITY.MD](SECURITY.MD) — security policy.
- [PACKAGE.JON](PACKAGE.JON) — package metadata file as currently named in the repository.
- [index.html](index.html) — interactive explainer page.

## Interpretation rule

Do not confuse a stage direction with verified scene state, or a JSON Patch fixture with an event record. Confirm the source scene document and event history before applying a state transition.
