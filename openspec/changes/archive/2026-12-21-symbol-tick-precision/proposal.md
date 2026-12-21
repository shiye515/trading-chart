# Proposal

## Why

Automatic displayed precision currently comes from the visible axis tick step, even when a Datafeed supplies a finer minimum price movement. That can hide valid quote digits in raw-price labels. Use resolved symbol tick metadata when available while retaining the existing fallback and explicit override.

## What Changes

- In automatic mode, use `SymbolInfo.minMove / SymbolInfo.priceScale` to choose enough decimal places for raw-price displays when both metadata values are valid.
- Keep explicit `pricePrecision` as the highest-priority override; retain current tick-step-derived automatic precision when metadata is missing or invalid.
- Keep percent/indexed axis labels formatted from their transformed scale step; raw legend values and raw-price labels use symbol tick precision.
- `@shiye515/trading-chart`: no public API, manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: derive automatic raw-price formatting precision from resolved minimum tick metadata when supplied.

## Impact

Affects precision selection, renderer/legend formatting, Datafeed-backed symbol tests, README and existing price precision specifications. No changeset is required because no public API contract is added.

## Non-Goals

- Quantizing data, scale coordinates or callback values to tick increments.
- Changing explicit `pricePrecision` semantics or inventing tick metadata for static/synthetic data.
