# Design

## Context

See the proposal and component delta. The renderer derives tick-step precision from visible axis labels; the legend uses value-based defaults. `pricePrecision` is an explicit override passed into the renderer and legend, while resolved Datafeed metadata is available separately as `SymbolInfo`.

## Goals / Non-Goals

**Goals:**

- Derive automatic raw-price decimals from a valid symbol tick size.
- Preserve existing behavior when metadata is absent or not exactly representable.
- Keep percent/indexed axis labels in transformed units and explicit overrides unchanged.

**Non-Goals:**

- Altering market values, callbacks, price coordinates or automatic tick generation.
- Adding or changing public props and package exports.

## Decisions

1. **Compute tick precision with a small pure helper.** Validate `minMove` and `priceScale` as positive integers, divide to get the minimum tick, and find the smallest decimal count 0–10 that makes `tick × 10^digits` an integer within floating-point tolerance. For non-terminating or out-of-range precision, return `null`. Hard-coding `ceil(-log10(tick))` was rejected because fractional increments such as 0.25 need two digits.

2. **Resolve precision once from active SymbolInfo.** Compute optional metadata precision when the resolved feed symbol changes and reuse it in the chart's legend, main renderer and alert announcements. Static/synthetic charts keep their existing defaults. Invalid metadata is treated as absent and never blocks symbol loading.

3. **Preserve explicit override and unit boundaries.** A valid `pricePrecision` prop is used exactly as before. When omitted, metadata precision formats raw-price legend values, raw price differences, drawings/measurement prices and raw axis/crosshair/latest labels in regular/log modes. Percent/indexed axis and crosshair labels remain based on visible transformed tick spacing. The metadata precision is not applied to normalized comparison values.

4. **Keep separate raw and transformed formatting inputs.** Add an optional symbol precision value to renderer input rather than replacing the existing explicit `pricePrecision`. `priceLabel` uses metadata only in regular/log modes; legend/drawing/alert readouts use raw metadata precision unless a valid explicit prop overrides it.

## Risks / Trade-offs

- [Risk] A rational tick may not have an exact finite decimal representation within 10 places. → Return null and preserve current automatic formatting.
- [Risk] Malformed Datafeed metadata could affect formatting. → Validate positive integer fields and finite positive ratios before use.
- [Trade-off] Relative axis labels do not reflect instrument tick precision. → They describe transformed percent/index values rather than raw quote prices.

## Migration Plan

Add the pure precision helper and tests; thread resolved metadata precision through renderer, legend, drawings and price-alert text with explicit prop precedence. Add Datafeed-backed regression tests, update README and the existing precision spec, and run strict OpenSpec validation plus `pnpm check`. No scratch consumer project has been run.
