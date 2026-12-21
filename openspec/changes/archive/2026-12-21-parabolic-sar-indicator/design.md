# Design

## Context

See `proposal.md` and the SAR delta. Built-in indicators support price overlays and decimal input controls. The overlay renderer maps their line plots to the shared price scale, so SAR can reuse it without a new drawing primitive.

## Goals / Non-Goals

**Goals:**

- Add overlay `sar` with acceleration step 0.02 and maximum 0.2.
- Implement trend initialization from two valid closes, extreme-point acceleration, two-bar constraints and reversal.
- Restart after invalid OHLC and emit no coordinates from invalid state.

**Non-Goals:**

- Dots, alerts, strategy execution or automatic trading.
- Changes to shared price-scale or pane layout policy.
- New public API or dependencies.

## Decisions

1. **Initialize after two consecutive valid bars.** Trend is up when the second close is greater than or equal to the first; otherwise it is down. Initial SAR is the first bar's low in an uptrend or high in a downtrend. Initial extreme point is the maximum of the two highs or minimum of the two lows respectively. Emitting a SAR before trend direction can be inferred was rejected.

2. **Use standard acceleration and clamp rules.** Each candidate advances previous SAR toward the extreme point by `AF * (EP - SAR)`. In an uptrend, clamp it no higher than the prior two lows; in a downtrend, no lower than the prior two highs. New extremes increment AF by step up to maximum; a reversal places SAR at the prior extreme and resets AF to step.

3. **Constrain decimal inputs.** Step is limited to 0.01–0.2 and maximum to 0.02–1.0; effective maximum is at least the step. This protects the recurrence and keeps settings meaningful.

4. **Restart after invalid input.** A bar with non-finite high/low/close or high below low emits null and clears trend state. The next two consecutive valid bars initialize a new trend. Skipping invalid bars while retaining EP/AF was rejected because it applies old trend state across a data gap.

5. **Reuse the main price overlay renderer.** SAR is a line plot in the overlay group, not dots. Dots were rejected because existing built-in plots support lines and a spot marker renderer would require a separate visual primitive.

No scratch consumer project was run. Calculation tests, overlay/root tests, Playground and full package checks will verify the behavior.

## Risks / Trade-offs

- [Risk] Different initial-trend conventions produce different early SAR values. → Specify close-to-close direction and exact initial SAR/EP, then test it.
- [Risk] Extreme finite inputs can overflow the recurrence. → On non-finite state, emit null and restart initialization.
- [Trade-off] The renderer shows a continuous line rather than independent SAR dots. → Keep one readable overlay line consistent with current plot capabilities.

## Migration Plan

Register SAR and its decimal inputs; add formula, overlay and root tests; document and add a minor changeset; verify Playground/package. Existing chart configurations need no migration.
