# Design

## Context

See `proposal.md` and the Williams %R delta. The built-in catalog supports separate-pane line plots, and the pane renderer already defines fixed ranges and reference guides for bounded oscillators.

## Goals / Non-Goals

**Goals:**

- Register `williamsR` with period 14 by default and a separate line pane.
- Compute the lookback high/low position with aligned nulls for incomplete or invalid windows.
- Give the pane a fixed -100 to 0 scale with -80/-20 guides.

**Non-Goals:**

- Smoothing or signal-line variants.
- Additional price sources, alerts or trading strategies.
- Changes to Stochastic or other oscillator behavior.

## Decisions

1. **Use a direct rolling-window formula.** For each full valid OHLC window, calculate `-100 * (highestHigh - close) / (highestHigh - lowestLow)`. This follows the standard Williams %R definition and avoids smoothing that could hide the current range position. A zero range returns -50 as the neutral value.

2. **Validate each window independently.** A window containing non-finite OHLC or high below low yields null. Later windows become valid once the bad bar leaves the lookback; clearing an entire session-wide state was rejected because the formula is a finite rolling window.

3. **Constrain lookback to 1–500.** Reuse the existing integer period normalization and expose a `Length` input with default 14. A separate smoother setting is out of scope.

4. **Render a fixed signed scale.** Use -100 to 0 regardless of sampled values and draw -80/-20 guides; extend the existing bounded-oscillator behavior. A data-dependent scale was rejected because identical values should keep the same visual meaning across bars and symbols.

No scratch consumer project was run. Calculation, pane-renderer, root/layout, Playground and package tests verify the behavior.

## Risks / Trade-offs

- [Risk] A flat range can divide by zero. → Return neutral -50 explicitly.
- [Risk] Off-by-one lookback behavior can shift the first value. → Test exact input/output alignment with a small window.
- [Trade-off] The pane shows fixed full range even when visible values occupy a narrow region. → Preserve interpretable 0 and -100 extremes and reference zones.

## Migration Plan

Add the definition and renderer behavior, test picker/settings/layout and package exports, document the formula and release with a minor changeset. Existing saved layouts require no migration.
