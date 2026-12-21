# Design

## Context

See `proposal.md` and the OBV delta. Built-ins consume aggregated raw OHLCV bars and return aligned points. `volume` renders per-bar columns; OBV needs a cumulative line with a signed price scale anchored at zero.

## Goals / Non-Goals

**Goals:**

- Add a no-input `obv` built-in with a separate-pane line.
- Start the first valid value at zero and update the cumulative value by current-bar volume based on close direction.
- Emit null for invalid close/volume and resume from the retained cumulative total without classifying the gap bar.
- Ensure the axis contains zero and show a subdued zero baseline.

**Non-Goals:**

- OBV moving averages, signals, alerts or normalization.
- New API props, exports or dependencies.
- Changes to the existing Volume histogram.

## Decisions

1. **Use standard close-direction accumulation.** If close rises versus the previous valid close, add current volume; if it falls, subtract current volume; if unchanged, keep the total. The first valid bar initializes OBV at zero. Using candle open/close direction was rejected because OBV compares consecutive closing prices.

2. **Preserve cumulative state through invalid bars, reset only the comparison close.** Invalid close, non-finite volume or negative volume outputs null, leaves the cumulative total intact and clears the previous-close reference. The next valid bar outputs the unchanged total and establishes a new reference; later valid bars resume accumulation. Resetting total to zero after every gap was rejected because it would discard prior history.

3. **Keep raw cumulative units and anchor the auto scale at zero.** Values remain cumulative volume units, can be positive or negative, and are not clamped. The renderer includes zero and draws a dashed zero baseline. Per-bar histogram output was rejected because the built-in Volume study already provides it.

4. **Reuse existing built-in infrastructure.** OBV uses no input controls, one line plot and existing picker, legend, layout, template and pane behavior. No public types or APIs are needed.

No scratch consumer project was run. Unit/root tests, Playground and the package gate will validate the implementation.

## Risks / Trade-offs

- [Risk] Invalid volume makes one directional update unknowable. → Output null and resume comparisons after the next valid close while retaining cumulative history.
- [Risk] Cumulative totals can grow or overflow on extreme data. → Guard every update for finiteness; restart the accumulator at zero after overflow.
- [Trade-off] Raw OBV magnitudes vary with symbol volume. → Keep standard units; normalization is a separate study.

## Migration Plan

Register OBV, add calculator/renderer/root tests, document it and add a minor changeset. Validate Playground, specs and package; existing layouts require no migration.
