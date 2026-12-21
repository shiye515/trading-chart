# Design

## Context

See the proposal and delta. `IndicatorDefinition.calculate` currently receives only bars and numeric inputs. Resolved feed metadata already provides the exchange timezone; static-data charts have no exchange metadata.

## Goals / Non-Goals

**Goals:**

- Add an optional calculation context with the exchange timezone and pass it through the indicator pipeline.
- Add a no-input VWAP overlay that weights HLC3 by positive volume and resets by exchange-local date.
- Preserve existing custom indicator definitions that accept only `(bars, inputs)`.

**Non-Goals:**

- Use session segments to identify opening minutes; aggregation buckets may begin before the first in-session minute.
- Add source selectors, bands or custom anchor settings.

## Decisions

1. **Use an optional third calculation argument.** Add `IndicatorCalculationContext` and pass it to built-ins and custom definitions. Existing two-argument calculations remain valid in JavaScript/TypeScript. This is smaller and more backward-compatible than adding public component props or changing input values to non-numeric types.

2. **Reset on exchange-local calendar-date changes.** Use the resolved symbol timezone from the datafeed, with UTC for static data and invalid/missing timezone. This gives a deterministic daily reset across DST without needing to infer a precise session open from aggregated bars. It is chosen over segment-start detection because an hourly bucket can begin before the session's first minute.

3. **Use cumulative typical-price weighting.** Typical price is `(high+low+close)/3`. Positive-volume valid bars update cumulative price-volume and volume; zero-volume bars retain the current value, and invalid bars contribute nothing. A non-finite cumulative state remains blank until the next local-date reset.

4. **Keep VWAP as one overlay line.** No separate pane or public configuration is needed. Add it to the existing built-in catalog and use the shared price scale.

## Risks / Trade-offs

- [Risk] Daily local-date reset is not the exact opening instant for markets with overnight sessions. → Document the reset rule and retain session segments for a future explicit reset-policy API.
- [Risk] Older third-party definitions may ignore the new context. → The argument is optional and existing definitions remain callable.
- [Risk] A very large cumulative total can overflow. → Emit null until the next local-date reset rather than exposing non-finite coordinates.

## Migration Plan

Add the optional context type and pipeline forwarding, implement VWAP, update catalog/root/package tests, README and minor changeset, then run Playground and `pnpm check`. Existing saved layouts and indicator configurations require no migration.
