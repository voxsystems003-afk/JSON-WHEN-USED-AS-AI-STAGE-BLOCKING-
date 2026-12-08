# Scene State and JSON Patch

This directory defines a scene-state layer alongside the repository's AI stage-blocking format.

## Keep the layers distinct

1. **Stage definition** describes performance direction: who speaks, to whom, and through what medium.
2. **Scene state** records structured entities and relationships, including actors, props, and attachment metadata.
3. **State transition** applies ordered mutations to a scene-state document. This directory uses JSON Patch (RFC 6902) for that purpose.

The existing `post-stage-runtime.schema.json` remains the post-stage performance/runtime envelope. It is not repurposed as an actor-and-prop database.

## THE ORDER governs validation

The exact Stage One sequence is defined in [THE_ORDER.md](../THE_ORDER.md). Run its six gates in order: incoming structure, references, transition permission, ordered patch application, resulting-scene validation, and reproducibility. A gate advances only on `TRUE`; `FALSE` or `UNVERIFIED` stops progression. The order of operations inside the JSON Patch array must also be preserved exactly.

## Files

- [`scene-state.schema.json`](scene-state.schema.json) defines the structural shape of `actors` and `key_props`.
- [`json-patch.schema.json`](json-patch.schema.json) describes JSON Patch operation arrays.
- [`examples/attach-toaster-to-tracked-loader.patch.json`](examples/attach-toaster-to-tracked-loader.patch.json) preserves the supplied two-operation toaster attachment patch as a **test fixture**.

## Fixture status: not scene truth

The toaster patch is a reusable example of a proposed state transition. Its filename, prop name, parent reference, and `HeldForClassificationReview` state do **not** prove that the toaster has been recovered, attached, or entered into an authoritative live scene.

Do not treat this fixture as a record of an event that has occurred. Do not apply it to canonical scene state until the toaster acquisition event is confirmed by the active scene record or another designated source of truth.

The fixture intentionally preserves the supplied patch values. Its job is to demonstrate the data shape and intended relationship, not to decide when the event happened.

## What the toaster patch would express if applied

The first operation sets `actors[0].held_item_ref` to `prop_toaster`. The second appends a prop record whose `parent_actor` is `actor_tracked_loader`, attached at `ParcelGrip` in `parent_relative` transform space.

Those two references are intended to agree:

- actor `held_item_ref` → prop `prop_id`
- prop `parent_actor` → actor `actor_id`

## Preconditions

Before applying the fixture, the target document must:

- contain an `actors` array with an actor at index `0`;
- have `actor_id: "actor_tracked_loader"` at that index;
- contain a `key_props` array;
- have no existing `prop_id: "prop_toaster"` entry, unless the runtime deliberately handles replacement or reconciliation.

The actor and prop references must resolve to each other. The `ParcelGrip` attachment point must exist on the tracked loader, and the runtime must define the coordinate convention for `parent_relative`.

## Validation boundary

The scene-state JSON Schema validates record shape. In particular:

- `actors` and `key_props` are arrays;
- actor identity is `actor_id`, and prop identity is `prop_id`;
- `transform_space` is limited to `parent_relative` or `world`;
- `state` is any nonempty string. It is **not** an enumerated state list, so `HeldForClassificationReview` is structurally allowed.

JSON Schema does **not** by itself validate cross-record references, uniqueness of `actor_id` or `prop_id`, existence of `ParcelGrip`, event history, or the runtime meaning of the transform. The application/runtime must check those invariants.

The JSON Patch schema checks operation structure; it does not prove that the operations can be applied to a particular target document. A separate application test is needed for that.

The patch is ordered and not idempotent as written: applying it again can append a second `prop_toaster` entry. A runtime that may replay patches should check for an existing prop ID or use guarded operations before appending.
