# Design

## Context

See `proposal.md` and the Chaikin delta. Built-ins expose pure calculation functions; the shared EMA helper seeds from a complete SMA and resets on null inputs. ADL is a cumulative separate-pane series and the renderer has signed zero-baseline behavior.

## Goals / Non-Goals

**Goals:**

- Register `chaikinOscillator` with fast/slow lengths 3/10 by default.
- Calculate fast EMA of ADL minus slow EMA of ADL.
- Emit null until both lines are ready, and propagate ADL invalid gaps into EMA resets.
- Show a separate pane with zero in scale and a zero baseline.

**Non-Goals:**

- Signal EMA or histogram outputs.
- Independent custom inputs for ADL construction; compose the registered ADL definition.
- Changes to EMA or ADL calculations.

## Decisions

1. **Reuse the built-in ADL and EMA definitions.** Calculate ADL for the same bars, then calculate EMA series at fast and slow periods and subtract when both are finite. Duplicating the ADL formula was rejected to avoid divergence in invalid-bar handling.

2. **Use full-SMA seeded EMAs.** The existing EMA helper provides a full-period SMA seed and resets after null inputs. This was chosen over seeding from the first ADL value for deterministic warm-up shared with existing EMA studies.

3. **Normalize period inputs and maintain fast < slow.** Inputs use Fast length 3 and Slow length 10. Both are clamped as valid integers; if fast is not less than slow, swap their effective values, matching MACD's ordering behavior.

4. **Use the existing signed oscillator pane behavior.** Include zero in the visible value scale and draw the standard zero baseline. Do not force symmetric bounds, which would compress asymmetric signal ranges.

No scratch consumer project was run. Formula, gaps/warm-up, renderer, root/layout, Playground and package tests verify behavior.

## Risks / Trade-offs

- [Risk] ADL can contain gaps and restart its cumulative value. → Feed nulls to both EMA calculations so they reset and warm up from the new ADL segment.
- [Risk] A fast period may be configured longer than slow. → Swap normalized periods to keep the fast/slow interpretation stable.
- [Trade-off] Both EMAs need a full SMA seed, delaying the first value. → Prefer consistent and explicit warm-up over an earlier but differently seeded line.

## Migration Plan

Register Chaikin, add math and pane/root tests, document defaults and zero baseline, add a minor changeset, validate Playground and full package. Existing layouts need no migration.
