# HUMOR BARRIER

## First-pass architectural contract

**HUMOR BARRIER is a global, inherited interpretive container.** It sits once at the root of the stage/document context and applies across every declared layer below it. It is not a joke attached to one beat, and it is not a filter that blocks humor.

Its purpose is to prevent humor from being silently discarded, flattened, normalized as a typo, or separated from the technical meaning it carries.

## Placement and inheritance

Place one `humor_barrier` object at the document root. All child material inherits it: stage definition, scene metadata, every beat and dialogue line, visual direction, props and delayed visual gags, scene-state descriptions, state-transition examples, documentation, summaries, reviews, and transformations.

Do not copy the full barrier into every beat. The root container is the shared context; local annotations point to particular cues.

## What it protects

- Original wording and character voice.
- Timing, ordering, juxtaposition, and delayed reveals.
- Running gags and callbacks, including references whose payoff occurs later.
- The comedic reading and the technical reading together.
- The difference between comic dialogue and a literal event or verified state.

The barrier does not assume every segment is humorous. Humor presence is assessed locally from the material and its context. The global container is always in scope; the presence of a joke is not presumed.

## First-pass handling sequence

1. Read the whole relevant scene or document, not just an isolated line.
2. Notice possible signals: incongruity, wordplay, irony, character banter, meta-humor, running gags, and delayed visual cues.
3. Preserve the original cue and its position. Add an annotation only where it helps locate or explain the cue.
4. State what the humor is doing and, separately, what the line literally establishes.
5. If intent is unclear, preserve the material and flag the ambiguity. Ask before deleting, rewriting, or neutralizing it.
6. Do not invent jokes or attribute humor merely because a reader finds something amusing.

## Boundary rules

- Humor is part of scene semantics, not disposable decoration.
- A joke is not proof that the event described in it occurred.
- A comic callback to a prop does not create a prop record or acquisition event.
- A humorous stage direction does not override factual evidence, safety constraints, or an explicit user correction.
- When converting formats, summarizing, reviewing, or executing a scene, preserve the humor-bearing text and the order that makes the humor work.

## Demonstration in the existing robot scene

The root `humor_barrier` has been added to [scema.script.json](scema.script.json). Its annotations point to existing lines:

- SB04: “The fourth wall is made of brackets.” The metaphor is funny and describes the JSON boundary.
- SB07–SB08: the impossible instruction to pick up a prop meets the reply “I am a string literal.” The joke is also about the difference between stage direction and textual representation.
- SB10: “Now, where is my key fob?” is a callback. It is not an acquisition record.

The source dialogue is retained. The annotations explain the cues; they do not replace the script.

## Machine-readable contract

[humor-barrier/humor-barrier.schema.json](humor-barrier/humor-barrier.schema.json) defines the barrier object. It validates the barrier object itself, not the entire existing scene script. The existing `post-stage-runtime.schema.json` describes a different root envelope; this first pass does not silently alter that schema or claim the current script conforms to it.

**Design rule:** the HUMOR_BARRIER is everywhere by inheritance, while humor itself is identified only where the material supports it.


## Cross-repository inheritance boundary

“Global” means global within the repository/document that declares the barrier. It does **not** mean that a root object in one Git repository silently governs another repository. GitHub connection, shared ownership, links, or sibling status do not create inheritance.

Each participating repository must declare its own root-level `humor_barrier` object and validate it against the shared contract. The declarations are local instances of the same rule, not separate interpretations of the rule.

Pass 3 applies that pattern to both connected projects:

- This repository declares the barrier in `scema.script.json`.
- `voxsystems003-afk/backstage-verification-game` declares the same barrier at the root of `project-context.json`.

Both instances use the same scope vocabulary and preservation rules. Their local annotations may differ: annotate only humor cues supported by that repository's material. An empty annotation list means no cue has been asserted in that instance; it does not mean the barrier is inactive.

The barrier remains an interpretive-preservation contract. A machine-readable declaration and a passing structural test do not, by themselves, prove that a model or runtime will obey it. No joke classifier or runtime rewrite mechanism is introduced by this pass.
