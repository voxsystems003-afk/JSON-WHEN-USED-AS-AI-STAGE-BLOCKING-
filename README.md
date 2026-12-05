<h1 align="center">✅</h1>

# JSON WHEN USED AS AI STAGE BLOCKING

**SCHEMA FOR AI MODELS**

Most people use prompts to ask an AI a question. This repository uses JSON to cast the AI in a play. 

When you drop a structured JSON payload into a model, you are not just passing data—you are providing **stage blocking**. You are defining who is speaking, who they are talking to, and the physical or digital medium of the exchange. 

This turns a generic "helpful assistant" into a specific actor bound by the constraints of the scene.

## The Concept: Who / Whom / How

Standard prompting relies on the AI's default training. Stage blocking overrides the default by explicitly defining the environment. 

- **Who** (The Speaker): The actor initiating the scene (e.g., `OPERATOR`, `SYSTEM`, `AUDITOR`).
- **Whom** (The Addressee): Who the speaker is facing (e.g., `MACHINE`, `USER`, `READER`).
- **How** (The Medium): The interface of the exchange. 
  - `keyboard` (deliberate, typed, visible)
  - `in-person` (voice, tone, immediate)
  - `device` (screen-mediated, isolated)
  - `cold-drop` (no prior context, read as a file)

When you define these fields, the AI stops trying to *help* you and starts trying to *be* the character. 

## The 曖昧 (Ambiguity) Principle

Why does this work? Because of **曖昧** (the Japanese concept of ambiguity). 

The JSON provides a rigid stage (the schema), but leaves the performance open (the dialogue). The AI is forced to fill in the emotional and contextual gaps. It knows *where* it is standing and *who* it is talking to, but it has to figure out *how* to act. 

## Tip: Use Boolean Tags for Conditional Blocking

When you need a specific stage direction, watermark, or UI element to appear only sometimes, use a **boolean tag** (`true` / `false`) in your schema.

Instead of writing long prose to explain that a prop is absent, just set `"prop_present": false`. If the AI (or the rendering engine) reads a boolean, it treats it as an absolute stage condition.

```json
"scene_metadata": {
  "watermark_active": true, 
  "media_overlay_present": false,
  "break_character": false
}
```

## Context alignment: carry the thread forward

This repository includes a portable interaction protocol for AI sessions: [CONTEXT_ALIGNMENT.md](CONTEXT_ALIGNMENT.md). It gives a model a practical order for reading the whole turn, recovering relevant context, inviting useful additional examples, comparing what the user supplies, and responding without turning the conversation into a checklist.

The machine-readable stage block is [context_alignment.stage.json](context_alignment.stage.json), validated against [context-alignment.schema.json](context-alignment.schema.json). For a fresh session, pass the JSON stage block as context and include the conversation history or source files whose specific contents need to be preserved. The block carries the method, not missing history or model state.
