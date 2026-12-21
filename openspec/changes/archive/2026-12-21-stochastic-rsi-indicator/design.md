# Design

## Context

See proposal and Stochastic RSI delta. Built-in RSI uses Wilder smoothing; Stochastic Oscillator already provides rolling ranges, nullable smoothing and a fixed 0–100 pane.

## Goals / Non-Goals

**Goals:**

- Add Stochastic RSI with RSI 14, stochastic lookback 14 and K/D smoothing 3/3 defaults.
- Reuse the RSI calculation and nullable simple moving average helper.
- Keep invalid-close gaps and staged warm-up aligned to source timestamps.
- Render K/D in a fixed 0–100 pane with 20/80 guides.

**Non-Goals:**

- Alternate price sources, alerting or divergence analysis.
- Modifying current RSI or Stochastic Oscillator calculations.
- Adding new plot styles or pane scaling behavior.

## Decisions

1. **Reuse the existing Wilder RSI output.** Stochastic RSI applies its rolling min/max to RSI values rather than recomputing close momentum; this preserves existing RSI gap/warm-up semantics.

2. **Normalize a full window of RSI values.** For each complete lookback, compute `(RSI-min)/(max-min)*100`, clamped to 0–100. If max equals min, use 50 to avoid division by zero.

3. **Smooth stages independently.** Apply the existing nullable SMA helper first to raw %K, then to smoothed %K for %D. A gap invalidates windows that include it; each stage recovers after its own complete warm-up.

4. **Use the existing bounded-oscillator pane renderer.** Add Stochastic RSI to the fixed-range and reference-level IDs; avoid a custom renderer path.

## Risks / Trade-offs

- [Risk] The combined lookbacks create a longer warm-up than RSI or stochastic alone. → Add tests asserting exact first-output alignment.
- [Risk] Flat RSI windows have no stochastic range. → Define raw %K as neutral 50 and test both lines.
- [Trade-off] Only simple K/D smoothing is provided. → Keep the built-in defaults familiar and defer alternative smoothing.

## Migration Plan

Add the study to the registry, pane renderer, main spec, README and minor changeset; validate the published ESM/CJS API and run Playground plus `pnpm check`. Existing configs/layouts are unaffected.
