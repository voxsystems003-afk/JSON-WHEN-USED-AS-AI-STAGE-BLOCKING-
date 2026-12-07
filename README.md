<h1 align="center">✅</h1>

# JSON WHEN USED AS AI STAGE BLOCKING

**SCHEMA FOR AI MODELS**

Most people use prompts to ask an AI a question. This repository uses JSON to cast the AI in a play.

When you provide a structured JSON payload to a model, you are not just passing data—you are providing **stage blocking**. You are defining who is speaking, who they are talking to, and the physical or digital medium of the exchange.

This turns a generic "helpful assistant" into a specific actor directed by the constraints of the scene. The structure provides explicit context; it does not guarantee that a model will follow every instruction.

## The Concept: Who / Whom / How

Standard prompting often relies on prose and surrounding context. Stage blocking makes the scene's roles and medium explicit.

- **Who** (The Speaker): The actor initiating the scene (e.g., `OPERATOR`, `SYSTEM`, `AUDITOR`).
- **Whom** (The Addressee): Who the speaker is facing (e.g., `MACHINE`, `USER`, `READER`).
- **How** (The Medium): The interface of the exchange.
  - `keyboard` (deliberate, typed, visible)
  - `in-person` (voice, tone, immediate)
  - `device` (screen-mediated, isolated)
  - `cold-drop` (no prior context, read as a file)

When you define these fields, the model receives a more specific performance frame: who is acting, who is being addressed, and what kind of exchange is taking place.

## The 曖昧 (Ambiguity) Principle

Why does this work? Because of **曖昧** (the Japanese concept of ambiguity).

The JSON provides a rigid stage (the schema), but leaves the performance open (the dialogue). The model receives explicit structural constraints while still having to interpret emotional and contextual gaps. It knows the assigned roles and medium, but the dialogue and performance can remain open.

## Tip: Use Boolean Tags for Conditional Blocking

When you need a specific stage direction, watermark, or UI element to appear only sometimes, use a **boolean tag** (`true` / `false`) in your schema.

Instead of writing long prose to explain that a prop is absent, use a value such as `"prop_present": false`. A consuming renderer or runtime can interpret that boolean as an explicit stage condition.

```json
"scene_metadata": {
  "watermark_active": true,
  "media_overlay_present": false,
  "break_character": false
}
```

## HUMOR BARRIER

A global, inherited interpretive container preserves humor across stage definition, dialogue, visual direction, scene state, transitions, source code, user-interface text, gameplay events, examples, tests, and documentation without assuming every segment is humorous. Each participating repository declares its own root instance in [project-context.json](project-context.json); the scene script also carries a standalone copy. Cross-repository inheritance is not automatic. The repository contract test checks both declarations against the shared schema subset and checks the documented mountain-goat delayed visual gag. See [HUMOR_BARRIER.md](HUMOR_BARRIER.md), its [JSON Schema](humor-barrier/humor-barrier.schema.json), and [tests/humor-barrier.test.js](tests/humor-barrier.test.js).

## Keep Three Layers Distinct

1. **Stage definition** describes performance direction: who speaks, to whom, and through what medium.
2. **Scene state** records structured entities and relationships, including actors, props, and attachment metadata.
3. **State transition** applies ordered mutations to a scene-state document. This repository uses JSON Patch for that purpose.

A stage direction does not prove that an event has occurred. A JSON Patch example is not an authoritative scene-state record.

## Core Files

- [Repository-level project context](project-context.json)
- [HUMOR_BARRIER contract test](tests/humor-barrier.test.js)
- [Repository-level project context](project-context.json)
- [HUMOR_BARRIER contract test](tests/humor-barrier.test.js)
- [Post-stage runtime schema](post-stage-runtime.schema.json)
- [Scene script example](scema.script.json)
- [Literal cabinet scene layout](SCENE_LAYOUT.yaml)
- [Scene-state guide](scene-state/README.md)
- [Scene-state schema](scene-state/scene-state.schema.json)
- [JSON Patch schema](scene-state/json-patch.schema.json)
- [Toaster attachment test fixture](scene-state/examples/attach-toaster-to-tracked-loader.patch.json)

## Repository Navigation

- [Flat repository map](tree.md)
- [AI-oriented project index](llms.txt)

The toaster attachment patch is a reusable test fixture demonstrating a proposed relationship. It does not assert that the toaster has already been recovered or attached. See the [scene-state guide](scene-state/README.md) for its preconditions and validation boundaries.
