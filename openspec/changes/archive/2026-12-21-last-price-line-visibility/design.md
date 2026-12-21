# Design

## Context

The current renderer draws a dashed latest-close guide and colored price-axis tag in one block. The legend and last bar already report current prices separately. Layout state stores display preferences per chart.

## Goals / Non-Goals

**Goals:**

- Hide the horizontal latest-close guide and its axis tag together.
- Keep legend latest-price and change values visible.
- Persist the preference with a visible default for older layouts.

**Non-Goals:**

- Hiding legend values or changing the guide's color/style.

## Decisions

1. **Add `showLastPriceLine` to layout state.** Default to `true`, serialize in new layouts and parse absent values as `true`. A separate Boolean is preferable to tying it to Status line OHLC/change visibility.

2. **Place the checkbox under Scales.** The guide and tag use the main price scale. Add `Show last price line` with the default checked state.

3. **Guard both guide and tag as one block.** When off, skip the dashed line and price-axis tag together, but continue drawing ticks, bars, indicators, crosshair and legend. Collision suppression for ticks applies only when the tag exists.

4. **Keep state chart-local.** Follow existing per-chart settings/layout flow without introducing a public prop or multi-chart synchronization.

## Risks / Trade-offs

- [Risk] The latest-price axis highlight is lost with the guide. → Keep the latest value and change in the legend, and name the checkbox explicitly.
- [Risk] Existing layouts omit the new Boolean. → Parse missing values as `true`.
- [Trade-off] Line and tag cannot be toggled separately. → Treat them as one latest-close guide indicator.

## Migration Plan

Add the state/layout field, Scales checkbox and guarded renderer block. Test defaults, hidden/visible rendering, legend independence and layout compatibility. Update README, then run `pnpm check`, strict OpenSpec validation and spec sync. No scratch project has been run.
