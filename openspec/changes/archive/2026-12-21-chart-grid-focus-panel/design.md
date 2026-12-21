# Design

## Context

See proposal and chart-grid focus delta. `TradingChartGrid` already stores the selected preset and independent column/row split ratios; every child panel remains mounted when not visible.

## Goals / Non-Goals

**Goals:**

- Temporarily expand one visible chart to fill the pane area.
- Restore the exact preset and split ratios that preceded focus.
- Preserve each chart instance and its local state throughout the transition.

**Non-Goals:**

- Persisting focused-panel state across remounts or reloads.
- Focusing hidden panels, changing panel order or synchronizing chart data.

## Decisions

1. **Keep focus state as a child index.** The selected preset and split ratios remain untouched while focused; derive the visible panel from the focus index. This avoids snapshotting and later restoring several pieces of grid state.

2. **Exit focus when the user selects another preset.** A layout-button action clears focus before applying the requested layout. This makes the user's explicit layout choice authoritative.

3. **Add a per-panel toolbar button.** Use an accessible button on each visible panel rather than a double-click gesture, which could conflict with chart view-reset behavior and be difficult to discover. In focus mode, replace it with a restore button.

4. **Keep hidden children mounted.** In focus mode, apply the existing hidden-panel behavior to other children so their viewports, drawings, subscriptions and indicators remain intact.

## Risks / Trade-offs

- [Risk] A focus control could cover chart content. → Place it in a small overlay at the panel's top-right and reveal it clearly on hover or keyboard focus.
- [Trade-off] Focus applies only to visible panels. → Users can select a layout that reveals the desired panel before focusing it.

## Migration Plan

Add focus state and controls to `TradingChartGrid`, then extend component tests to cover focus, restore, layout changes and child state retention. Verify the control in the Playground, update README and add a minor changeset. Run `pnpm check`; no existing consumer props change.
