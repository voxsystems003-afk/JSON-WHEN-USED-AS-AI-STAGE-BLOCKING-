# Scene State and JSON Patch

This directory adds a scene-state layer alongside the repository's AI stage-blocking format.

## Keep the layers distinct

1. **Stage definition** describes performance direction: who speaks, to whom, and through what medium.
2. **Scene state** records structured entities and relationships, including actors, props, and attachment metadata.
3. **State transition** applies ordered mutations to a scene-state document. This directory uses JSON Patch (RFC 6902) for that purpose.

The existing `post-stage-runtime.schema.json` remains the post-stage performance/runtime envelope. It is not repurposed as an actor-and-prop database.

## Files

- `scene-state.schema.json` defines the structural shape of `actors` and `key_props`.
- `json-patch.schema.json` describes JSON Patch operation arrays.
- `examples/attach-toaster-to-tracked-loader.patch.json` preserves the supplied two-operation patch.

## What the toaster patch expresses

The first operation sets `actors[0].held_item_ref` to `prop_toaster`. The second appends a prop record whose `parent_actor` is `actor_tracked_loader`, attached at `ParcelGrip` in `parent_relative` transform space.

Those two references are intended to agree:

- actor `held_item_ref` → prop `prop_id`
- prop `parent_actor` → actor `actor_id`

## Preconditions and validation boundary

The target document must already contain an `actors` array with an actor at index `0`, and a `key_props` array. The actor at index `0` must have `actor_id: "actor_tracked_loader"`.

JSON Schema validates record shape. It does **not** by itself validate cross-record references, uniqueness of `prop_id`, existence of the `ParcelGrip` attachment point, or the runtime meaning of the transform. The application/runtime must check those invariants.

The patch is ordered and not idempotent as written: applying it again can append a second `prop_toaster` entry. A runtime that may replay patches should check for an existing prop ID or use guarded operations before appending.
