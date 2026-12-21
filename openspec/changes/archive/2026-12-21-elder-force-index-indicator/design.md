# Design

## Context

See `proposal.md` and the Force Index delta. The shared EMA helper uses a complete-SMA seed and resets whenever its input is null. Signed indicator panes already include a zero baseline for momentum studies.

## Goals / Non-Goals

**Goals:**

- Add `elderForceIndex` with EMA length 13.
- Compute price-change × current volume, then apply the existing EMA recurrence.
- Insert nulls at invalid input boundaries so EMA warm-up restarts.
- Display a separate signed pane with zero baseline.

**Non-Goals:**

- Raw-force line or additional smoothing line.
- Volume normalization or logarithmic transform.
- Changes to existing EMA and ROC definitions.

## Decisions

1. **Use close-to-close change times current volume.** First bar has no prior close and therefore no raw force. This matches the definition of price change multiplied by volume; using candle open-to-close was rejected because it ignores inter-bar movement.

2. **EMA-smooth the raw force with a 13-bar default.** Reuse the shared EMA helper, including its full-SMA seed, rather than starting the EMA immediately from the first raw force. This gives predictable warm-up consistent with existing indicators.

3. **Reset on any invalid transition input.** A missing/non-finite close, non-finite or negative volume creates a null raw-force entry. Because EMA resets on null, its seed restarts and only emits after another 13 consecutive valid raw-force values. The first close after a gap establishes a new reference and produces no force.

4. **Normalize the input period to a positive integer.** Reuse the existing 1–500 period policy. No extra controls are introduced.

5. **Reuse the signed oscillator pane and zero baseline.** Keep autoscale responsive to force magnitude but include zero. A fixed range was rejected because Force Index is unbounded and volume scale varies by symbol.

No scratch consumer project was run. Calculation, renderer, root/layout, Playground and package checks verify the behavior.

## Risks / Trade-offs

- [Risk] Large prices and volumes can overflow raw force. → Null the raw value so the EMA resets instead of propagating Infinity.
- [Risk] Invalid bars can otherwise bridge unrelated price segments. → Reset the previous-close reference and EMA seed across any invalid input.
- [Trade-off] Full-period EMA seeding delays the first plotted value. → Prefer explicit, consistent warm-up over an undocumented partial seed.

## Migration Plan

Add Force Index and tests, document its formula/default, publish a minor changeset, and verify the chart pane and saved layouts in Playground. Existing layouts need no migration.
