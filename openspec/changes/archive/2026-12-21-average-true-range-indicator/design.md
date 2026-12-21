# Design

## Context

See `proposal.md` and the indicator delta. Built-in indicators consume aggregated raw OHLCV bars and render in overlay or independent panes. RSI already uses Wilder smoothing, and separate panes provide synchronized x-coordinates and independent axes.

## Goals / Non-Goals

**Goals:**

- Add `atr` as a separate-pane built-in with default `period: 14`.
- Compute True Range from current high/low and prior close, seed ATR with the first full period's arithmetic mean, then apply Wilder recurrence.
- Define deterministic first-bar and invalid-gap handling, with no non-finite outputs.

**Non-Goals:**

- ATR bands/stops, directional classification or trading signals.
- Percentage normalization or alternate smoothing methods.
- New dependencies, public API props or package exports.

## Decisions

1. **Calculate standard True Range.** For bars after the first valid bar, use `max(high-low, abs(high-prevClose), abs(low-prevClose))`; for the first bar after the start or a data gap use `high-low`. A gap-aware first bar was chosen over producing null because it retains a meaningful range and lets warm-up restart deterministically.

2. **Use a simple-average seed followed by Wilder recurrence.** For period `n`, emit the first ATR after `n` consecutive valid TR values as their arithmetic mean; subsequent values are `(previousATR*(n-1)+currentTR)/n`. This matches Wilder ATR rather than an EMA with `2/(n+1)`.

3. **Restart warm-up after invalid OHLC or arithmetic overflow.** An invalid bar emits null and clears previous close, seed values and current ATR. The next valid bar starts a new sequence with high-low. Skipping invalid bars while retaining state was rejected because it would treat separated bars as adjacent and distort True Range gaps.

4. **Render one separate-pane line using the existing indicator renderer.** ATR is non-negative and remains in raw price units. Automatic scale includes zero through the existing pane-range behavior. No special guides are added. A histogram was rejected because ATR is a continuous smoothed volatility line.

5. **Add ATR to the built-in catalog without new plot/config APIs.** Reuse standard numeric input normalization, legend, picker, templates and layout persistence. No new input type or package export is required.

No scratch consumer project was used. Unit tests, pane/root tests, Playground and package checks will verify the calculation and distribution.

## Risks / Trade-offs

- [Risk] Data gaps change the prior-close reference. → Reset the sequence and seed again from high-low after the gap.
- [Risk] Tiny negative results from floating-point arithmetic. → True Range inputs are non-negative; guard finiteness and clamp the final value to at least zero.
- [Trade-off] ATR remains in absolute price units, so symbols with different price scales have incomparable magnitudes. → This is standard ATR; normalization is a separate indicator.

## Migration Plan

Register the definition and inputs, add calculation/pane tests, document ATR, add a minor changeset and verify Playground/package. Existing configs and layouts need no migration.
