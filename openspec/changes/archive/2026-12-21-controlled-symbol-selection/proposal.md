# Proposal

## Why

`TradingChart` currently switches instruments internally after symbol search, but a React parent has no callback to keep external controls or linked application state synchronized. Add an explicit controlled mode while preserving the existing local-selection behavior for consumers who do not opt in.

## What Changes

- Add optional `onSymbolChange(symbol)` to `TradingChartProps`.
- When both `symbol` and `onSymbolChange` are supplied, symbol search and linked-grid requests call the callback and wait for the prop; layout restores for a different symbol request the change and fail atomically until the parent updates the prop and the user retries.
- Without that controlled pair, selections keep updating locally; a callback supplied alone reports changes without disabling local state.
- Publish the prop in ESM/CJS declarations; add a minor changeset, with no manifest changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: controlled and observable symbol selection.
- `packaging/npm-package`: exported `TradingChartProps.onSymbolChange` type.

## Impact

Affects `TradingChart`, chart-grid symbol synchronization, layout restoration, public type tests and README. No dependencies.

## Non-Goals

- Making symbol search queries controlled.
- Synchronizing external `symbol` prop changes across other grid panels.
