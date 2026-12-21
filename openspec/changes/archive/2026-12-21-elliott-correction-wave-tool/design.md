# Design

## Context

See proposal and Elliott Correction Wave delta. The chart now has Elliott Impulse Wave as a six-anchor pattern; both use the shared multi-anchor placement, editing, hit-test and layout lifecycle.

## Goals / Non-Goals

**Goals:**

- Add a four-anchor 0–A–B–C annotation using the same interaction model as impulse waves.
- Preserve chronological time order, preview, per-anchor labels, selection, undo/redo and layout persistence.
- Share line/label behavior between the correction renderer and hit testing.

**Non-Goals:**

- Validating Elliott price-wave rules or automatically identifying corrections.
- Target projections or other correction patterns.

## Decisions

1. **Reuse generic multi-anchor handling.** Add a correction-wave drawing type with an anchor count of four; impulse-wave count remains six and other tools keep their counts.

2. **Use a fixed label sequence.** The first anchor is the correction origin (`0`), followed by `A`, `B` and `C`. This makes the drawing's visible interpretation predictable without inferring rules from prices.

3. **Require strictly increasing anchor times at commit.** An out-of-order fourth click clears placement without a history entry and leaves the tool active, matching the impulse tool's interaction.

4. **Derive geometry from stored anchors.** Consecutive segments and labels are calculated during preview and rendering; the shared polyline path is reused by hit testing.

## Risks / Trade-offs

- [Risk] Labels may overlap when pivots are close. → Offset labels from each pivot consistently and keep all four handles available for correction.
- [Trade-off] The tool does not judge whether an A–B–C shape follows Elliott rules. → Treat it strictly as a user-authored annotation.

## Migration Plan

Add a four-point geometry helper and wire it into types, multi-anchor count, commit validation, renderer, hit testing, layout state, Patterns menu and Quick Search. Add unit/root tests, README and a minor changeset; verify in the Playground and run `pnpm check`. Existing layouts remain valid because they contain no Elliott Correction Wave objects.
