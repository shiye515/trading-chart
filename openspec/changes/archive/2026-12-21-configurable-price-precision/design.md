# Design

## Context

See the proposal and component/package spec deltas. `renderer.ts` derives decimal count from the current tick step for axes and the latest-price tag. The legend formats OHLC and change values independently, while crosshair callbacks expose raw numeric values. A precision override therefore needs to reach both renderer and legend display paths without changing data or scales.

## Goals / Non-Goals

**Goals:**

- Apply one bounded integer precision consistently to every displayed primary-price surface.
- Preserve automatic tick-derived precision when the prop is absent or invalid.
- Keep raw data and callback values unchanged.

**Non-Goals:**

- Formatting non-price values such as volume, indicators, dates or measurement counts.
- Persisting the override in layouts or interpreting it as tick size.

## Decisions

1. **Use an integer `pricePrecision` prop from 0 through 10.** This is a direct override of fractional digits and is easier to understand than a price-format object with one field. Locale or formatter callbacks were rejected because they introduce broader numeric-format and stability concerns.

2. **Centralize precision selection in price formatting.** Extend the shared formatter to accept an optional precision and use the existing step-derived precision when the value is absent or invalid. Thread the same option into the legend and renderer so axis labels, latest tags, OHLC/change values and crosshair price labels agree. Keep callback numbers and underlying `Bar` values untouched.

3. **Treat invalid runtime values as automatic mode.** Although TypeScript consumers see an optional number, JavaScript can pass fractions, non-finite values or out-of-range values. Ignore these rather than throwing or clamping them, preserving current chart usability.

4. **Do not store the prop in chart layout state.** It is a presentational option owned by the current component instance, so layout load/save and symbol changes do not rewrite it.

## Risks / Trade-offs

- [Risk] Some precision choices can hide distinctions smaller than one displayed digit. → Document this as display-only; retain full-precision callback and data values.
- [Risk] A missed label path could show inconsistent decimals. → Add renderer and component assertions for axis/latest tag and legend/crosshair output.
- [Trade-off] Values beyond ten decimals are not supported. → Match the existing renderer's six-decimal automatic cap while allowing a modest explicit range through ten.

## Migration Plan

Add the prop and formatter propagation, test precision 0/3/default/invalid values across chart labels and raw callbacks, typecheck ESM/CommonJS declarations, update README and a minor changeset, then run `pnpm check` and strict OpenSpec validation. No scratch consumer project has been used; package tests will verify the built exports map.
