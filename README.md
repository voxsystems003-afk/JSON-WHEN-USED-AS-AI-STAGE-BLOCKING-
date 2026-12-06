# JSON WHEN USED AS AI STAGE BLOCKING

**Schema and examples for AI stage blocking.**

Most people use prompts to ask an AI a question. This repository uses structured JSON to describe a performance: who is speaking, whom they address, and how the exchange is mediated.

## The concept: who / whom / how

- **Who** — the actor initiating the scene (for example, `OPERATOR`, `SYSTEM`, or `AUDITOR`).
- **Whom** — the addressee (for example, `MACHINE`, `USER`, or `READER`).
- **How** — the medium of the exchange (for example, `keyboard`, `in-person`, `device`, or `cold-drop`).

The JSON provides a structured stage while leaving the performance details open to interpretation within the supplied constraints.

## Keep three layers distinct

1. **Stage definition** describes performance direction: who, whom, and how.
2. **Scene state** records structured entities and relationships, including actors, props, and attachments.
3. **State transition** applies ordered mutations to scene state, using JSON Patch.

The stage-blocking format does not, by itself, prove that a described event has occurred. Likewise, a patch example is not an authoritative scene-state record.

## Core files

- [Post-stage runtime schema](post-stage-runtime.schema.json)
- [Scene script example](scema.script.json)
- [Literal cabinet scene layout](SCENE_LAYOUT.yaml)
- [Scene-state guide](scene-state/README.md)
- [Scene-state schema](scene-state/scene-state.schema.json)
- [JSON Patch schema](scene-state/json-patch.schema.json)
- [Toaster attachment test fixture](scene-state/examples/attach-toaster-to-tracked-loader.patch.json)

## Repository navigation

- [Flat repository map](tree.md)
- [AI-oriented project index](llms.txt)

For the toaster fixture's status and preconditions, see [Scene State and JSON Patch](scene-state/README.md). It demonstrates a proposed attachment; it does not assert that the toaster has already been recovered.
