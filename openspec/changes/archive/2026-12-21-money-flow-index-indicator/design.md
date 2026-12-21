# Design

## Context

See `proposal.md` and the MFI delta. Built-in indicators consume raw bars and render in independent panes with aligned points. The existing 0–100 oscillator renderer already supports RSI and Stochastic guide levels and can be reused for MFI.

## Goals / Non-Goals

**Goals:**

- Add `mfi` with period 14, a 0–100 scale and 20/80 guides.
- Weight Typical Price by volume, classify each valid transition by Typical Price direction, and calculate the period ratio of positive to negative flow.
- Reset warm-up after invalid OHLC/volume; define a neutral result for zero total flow.

**Non-Goals:**

- Alternate price sources, smoothing, alerts or trade signals.
- Changes to existing indicator APIs or other studies.
- New dependencies or public exports.

## Decisions

1. **Use the magnitude of Typical Price times volume.** Calculate Typical Price from high/low/close and raw money-flow magnitude as `abs(TypicalPrice * volume)`; classify it as positive or negative by whether Typical Price rose or fell from the previous valid bar. Equal Typical Prices contribute zero. Absolute magnitude keeps direction separate from unusual signed prices while matching conventional behavior for positive-priced instruments.

2. **Warm up on period transitions, not period bars.** The first valid bar establishes a prior Typical Price but contributes no directional flow. Emit the first MFI after `period` consecutive valid comparisons, so with period 14 the first value is at index 14 for a gap-free sequence. Counting the initial unclassifiable bar as a flow observation was rejected.

3. **Reset across invalid required data.** A bar with non-finite/high<low OHLC, non-finite or negative volume, or non-finite money flow emits null and clears prior Typical Price and the rolling flow queues. The next valid bar only establishes a new base; later valid comparisons refill warm-up. This avoids connecting flows across missing observations.

4. **Calculate from rolling positive/negative sums.** MFI is `100 * positiveSum / (positiveSum + negativeSum)`. If the total is zero, output 50; if only one side is nonzero, the formula yields 100 or 0. Overflow or non-finite results emit null and restart the sequence rather than propagating infinity.

5. **Reuse the 0–100 oscillator pane renderer.** Add `mfi` to the existing bounded-axis branch and emphasize 20/80 guides. A separate renderer type was rejected because no new visual primitive is required.

No scratch consumer project was run. Calculator tests, pane/root tests, Playground and package checks will validate the behavior.

## Risks / Trade-offs

- [Risk] Invalid volume breaks MFI history as well as price gaps. → Treat it as a required input and restart warm-up.
- [Risk] Zero or extreme volume windows can produce zero or overflowing sums. → Define zero-total as 50 and guard non-finite calculations.
- [Trade-off] Absolute price units are implicit in the flow magnitude. → MFI is bounded after ratio normalization; no normalization prop is introduced.

## Migration Plan

Register the definition and period input, add calculation/pane/root tests, document MFI, add a minor changeset and verify Playground/package. Existing chart layouts require no migration.
