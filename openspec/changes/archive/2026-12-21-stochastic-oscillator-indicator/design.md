# Design

## Context

See `proposal.md` and the indicator delta. Built-in indicators consume raw OHLCV bars and return one value record per input bar. Separate-pane line plots already use independent axes and synchronized time coordinates.

## Goals / Non-Goals

**Goals:**

- Add the built-in `stochastic` definition with configurable lookback, `%K` smoothing and `%D` smoothing (14/3/3 defaults).
- Calculate rolling raw `%K = 100 * (close - lowestLow) / (highestHigh - lowestLow)`, then apply sequential simple moving averages for `%K` and `%D`.
- Show both lines in a separate pane with fixed 0/20/80/100 reference levels.
- Preserve existing indicator registry, templates, legend, and pane lifecycle behavior.

**Non-Goals:**

- Stochastic RSI, alerts or strategy execution.
- Changes to existing indicator settings, public API shape or pane allocation policy.
- Additional dependencies or public exports.

## Decisions

1. **Use sequential simple moving averages.** Compute raw %K on a `lookback` bar high/low window, apply a `kSmoothing`-period SMA to form %K, then a `dSmoothing`-period SMA to form %D. This standard slow stochastic sequence was chosen over a single raw %K or EMA smoothing to provide the usual signal pair while keeping calculation deterministic.

2. **Use OHLC rolling windows.** High and low are taken from the exact trailing window and close from its final bar. If any OHLC input in the window is non-finite, raw %K is null; later windows recover naturally once the gap leaves. A zero range yields raw %K 50, avoiding division by zero and representing a neutral reading instead of 0 or 100.

3. **Clamp numerically valid outputs to [0, 100].** The source formula is bounded; clamp guards tiny floating-point excursions. Smoothing ignores no gaps: a smoothing output is present only when its full contiguous window has finite values. This prevents silently bridging invalid market data.

4. **Add fixed reference levels in the pane renderer for this study id.** Draw 20 and 80 as subdued guides and retain axis ticks at 0/20/40/60/80/100. Customizing these levels per instance was rejected as outside the current API.

5. **Keep the indicator in the built-in catalog.** No renderer type extension is necessary; reuse two line plots, indicator input controls and existing separate-pane/legend mechanisms. A new study family or package subpath was rejected as unnecessary.

No scratch consumer project has been run. Calculation tests, registry/picker tests, renderer/root tests and Playground validation will exercise the selected behavior; full package tests will verify published builds.

## Risks / Trade-offs

- [Risk] Invalid OHLC inside a rolling window delays valid output until that window expires. → Keep nulls explicit and let the line renderer break across gaps.
- [Risk] Adding a seventh built-in can invalidate exact registry-count expectations. → Update unit, picker and package root assertions together.
- [Trade-off] Fixed 20/80 reference levels cannot be customized. → Add customization only in a later settings-focused change.

## Migration Plan

Register the definition and default settings, implement pure calculations, add pane guides/tests, document and add a minor changeset. Existing indicator configs and chart layouts need no migration.
