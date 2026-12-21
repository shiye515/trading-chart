# Design

## Context

See proposal and Chaikin Volatility delta. The built-in EMA helper uses a complete-period SMA seed and resets after nullable input gaps; the pane renderer supports auto-scaled signed studies and zero baselines.

## Goals / Non-Goals

**Goals:**

- Compute EMA of valid high-low range, then its lagged percentage change.
- Default EMA and ROC lengths to 10 and allow both to be configured.
- Keep values aligned to source bars; gaps restart EMA warm-up and ROC lag windows.
- Render a signed line in its own pane with a zero baseline.

**Non-Goals:**

- Changing Chaikin Oscillator or Chaikin Money Flow.
- Alternative range inputs, smoothing or normalized metrics.
- Alerts or volatility regime classification.

## Decisions

1. **Reuse the built-in EMA helper.** Feed it nullable high-low ranges so it shares existing SMA-seed and gap-recovery semantics.

2. **Require a complete lag window.** Emit ROC only when the current EMA and the value `rocLength` bars earlier are finite and all intermediate EMA values are valid. A zero prior EMA yields null to avoid division by zero.

3. **Use a signed separate pane.** Include zero in the pane range and render a zero baseline; do not clamp negative volatility change or use fixed bounds.

## Risks / Trade-offs

- [Risk] Flat ranges produce a zero denominator. → Return null for that ROC sample and test a later nonzero reference.
- [Risk] Invalid source bars can leave EMA state unready. → Reset through the nullable EMA input and assert exact recovery timing.
- [Trade-off] A simple 10/10 configuration does not include alternate period presets. → Keep both lengths editable as ordinary indicator inputs.

## Migration Plan

Add the built-in definition and renderer baseline flag, update registry/API spec, README and minor changeset, then verify chart settings, Playground and the full gate. No layout or datafeed migration is needed.
