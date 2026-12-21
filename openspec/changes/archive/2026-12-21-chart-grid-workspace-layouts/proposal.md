# Proposal

## Why

`TradingChartGrid` lets users arrange, resize and focus panels, but each child chart's state exists only in its live instance. Users need named workspaces that restore both the grid arrangement and each panel's chart configuration.

## What Changes

- Add an optional grid-layout storage adapter with a browser `localStorage` default and an explicit `null` opt-out.
- Add accessible Save grid layout and Chart grid layouts controls to save, load and delete named workspaces.
- Persist the preset, split ratios, panel count and each child `TradingChart`'s existing saved-layout state (symbol, interval, style, theme, indicators and drawings).
- Validate a workspace and prepare all child restores before applying any panel changes; reject mismatched panel counts or invalid content without partial restore.
- `@shiye515/trading-chart`: add grid storage types/helper and modify `TradingChartGrid` behavior. Add a minor changeset; no breaking changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add persistent named chart-grid workspaces.

## Impact

Affects grid component/context, chart layout-state capture/restore, storage adapter, dialogs, Playground, tests and README. No new dependencies.

## Non-Goals

- Persisting a focused-panel state.
- Saving arbitrary non-`TradingChart` React children.
- Synchronizing data or interactions between panels.
