# Design

## Context

See `proposal.md` and the Donchian delta. Built-in overlay definitions can emit multiple aligned line plots, and their renderer maps values to the shared price axis.

## Goals / Non-Goals

**Goals:**

- Add an overlay with upper, midpoint, and lower lines.
- Use the highest high and lowest low of a 20-bar rolling window.
- Leave all three values null for incomplete or malformed windows.

**Non-Goals:**

- Plot offset, channel fill, alerts, or strategy signals.
- High/low sources other than the input bars.
- Changes to other overlay calculations.

## Decisions

1. **Calculate direct rolling extrema.** For each window, use its maximum high and minimum low; midpoint is `lowest + (highest - lowest) / 2` to reduce overflow risk compared with summing then dividing. A moving average center was rejected because it would not be the channel midpoint.

2. **Require finite, ordered ranges.** Each bar in the window must have finite high and low with `high >= low`. Open and close are not required because the Donchian formula only uses extremes. Invalid bars invalidate each rolling window that contains them; later values recover as soon as a complete valid window is available.

3. **Use a length input normalized to 1–500.** Default to 20, matching the common channel lookback and existing integer input UI. No upper/lower offsets are added.

4. **Reuse the existing three-line overlay renderer.** Emit upper, middle and lower line plots on the price pane. Shading was rejected because current plot definitions do not expose channel-fill behavior.

No scratch consumer project was run. Calculation, root/layout, Playground and package checks will verify the behavior.

## Risks / Trade-offs

- [Risk] A malformed high/low could yield misleading channel bounds. → Null every window containing the malformed bar.
- [Risk] Large extrema could overflow a midpoint sum. → Use a difference-based midpoint and guard all outputs as finite.
- [Trade-off] The channel is unfilled. → Reuse the supported line overlay semantics; fill support can be a separate future rendering change.

## Migration Plan

Register Donchian, add calculation and overlay lifecycle tests, update README and minor changeset, validate Playground and full package. Existing layouts need no migration.
