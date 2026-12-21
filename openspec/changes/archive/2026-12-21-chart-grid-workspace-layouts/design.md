# Design

## Context

See proposal and workspace requirements. `TradingChart` already serializes and validates a single chart layout through `LayoutStorage`; `TradingChartGrid` currently owns the grid preset and split ratios.

## Goals / Non-Goals

**Goals:**

- Reuse the chart's existing state serialization for each panel rather than duplicate its schema.
- Store named workspace records separately from individual chart-layout records.
- Validate every child restore before applying workspace state.

**Non-Goals:**

- Persisting arbitrary React child state or focused-panel state.
- Replacing individual chart layout storage or its save/load controls.

## Decisions

1. **Use a grid-specific storage adapter.** Export `ChartGridLayoutStorage`, record/summary types and a `createLocalStorageChartGridLayoutStorage` helper. It has its own namespaced key and schema version; this avoids mixing workspace records into each chart's `LayoutStorage` list.

2. **Register child chart controllers through a private React context.** Each panel's `TradingChart` registers two operations: capture its serialized layout and prepare a restore. Non-chart children do not register, so workspace actions are unavailable until all panels are ready.

3. **Separate restore preparation from commit.** Refactor the chart's current layout loader so it can parse content and asynchronously resolve its symbol into a commit closure. `TradingChartGrid` prepares every panel first; only after all succeed does it apply the grid preset/ratios and invoke panel commits. This prevents a failed symbol resolution from leaving half the workspace restored.

4. **Use dedicated accessible dialogs.** Save and manage grid workspaces in dialogs backed by the adapter. Keep the existing per-chart Save/Chart layouts actions unchanged.

5. **Keep the grid controlled contract.** Loading a workspace calls `onLayoutChange` when the grid preset is controlled; the parent remains responsible for passing the requested preset back, while split ratios and child states restore through the grid.

## Risks / Trade-offs

- [Risk] Some children may not be `TradingChart` instances. → Keep normal grid rendering available but disable workspace actions with an explanation unless every child registered a controller.
- [Risk] A controlled chart child may not immediately accept restored settings. → Prepare using its current datafeed and report the request through the existing controlled callbacks; document that controlled props must respond to those callbacks.

## Migration Plan

Add the storage contract/helper, child controller context and save/manage dialogs. Extend chart-grid and package tests, document the storage API, integrate Playground, then run Playground restore acceptance and `pnpm check`. Existing grids without workspace storage keep their current behavior.
