# Design

## Context

See `proposal.md` and the CCI delta. Indicators consume aggregated raw OHLCV bars, return time-aligned values and use independent separate panes. Existing RSI, ATR and Stochastic indicators establish the built-in input, calculation, renderer, legend and persistence patterns.

## Goals / Non-Goals

**Goals:**

- Add `cci` as a separate-pane built-in with period 20.
- Compute Typical Price, its simple moving average and mean absolute deviation on a complete contiguous window.
- Render the CCI line and ±100 guides while allowing values outside the guide range.

**Non-Goals:**

- Additional smoothing of CCI, alternate price sources or alerts.
- Changes to other indicators or pane allocation.
- New dependencies or public API.

## Decisions

1. **Use bar Typical Price.** Compute `(high + low + close) / 3`, using individually divided terms to avoid overflow from summing large finite values. The bar must have finite high/low/close and `high >= low`; open and volume are irrelevant to CCI.

2. **Use a full contiguous window.** For each complete period, calculate the arithmetic mean TP and the mean of absolute deviations from that mean. Emit `(currentTP - meanTP) / (0.015 * meanDeviation)`. If mean deviation is zero, emit zero, representing no deviation. Returning null or infinity was rejected because identical prices have a meaningful neutral reading.

3. **Restart warm-up across invalid bars.** A window emits only if every bar is valid. This makes values recover naturally once the invalid bar leaves the trailing period; retaining older TP values across a gap was rejected because it would silently bridge missing prices.

4. **Keep CCI values unbounded and extend pane scale to ±100.** The renderer will ensure the scale includes the guide levels without clipping values beyond them, then draw subdued dashed references at -100 and 100. Capping CCI at the guide levels was rejected because it hides genuine outlying values.

5. **Reuse the built-in indicator pipeline.** Use one normalized integer input, one line plot, existing picker/legend/templates/layout behaviors and no new exported type. No new dependencies are required.

No scratch consumer project was run. Calculation/pane/root tests, Playground and package checks will verify the behavior; a separate type export check is not applicable because there is no public type addition.

## Risks / Trade-offs

- [Risk] Very small non-zero mean deviation can produce large CCI magnitudes. → Retain finite results without arbitrary clamping; ignore non-finite results and expose the raw scale.
- [Risk] Invalid bars postpone output until the trailing window is fully valid. → Keep gaps explicit and test recovery after the bar leaves the window.
- [Trade-off] The 0.015 constant is fixed. → Keep the UI focused; alternate constants would define a different indicator.

## Migration Plan

Register CCI and add its calculator, guides, tests, README entry and minor changeset. Verify picker, layout/template persistence, Playground and the full package gate. Existing layouts need no migration.
