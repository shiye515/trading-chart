# Proposal

## Why

The chart has no local way to watch a price threshold. Users must monitor the chart themselves or build alert state outside the component, even though the chart already knows the price under the pointer and the incoming bar updates.

## What Changes

- Add price-alert creation from the chart context menu at the pointer's raw price, with crossing-up, crossing-down and either-direction conditions.
- Show active alert levels on the price plot and provide a chart-local manager to inspect/remove alerts.
- Trigger each alert once when a subsequent primary close crosses its threshold; announce the event inside the chart with an accessible live status.
- Keep alerts in memory for the current chart instance and clear them when the data source or symbol changes. No browser notification or server integration.
- `@shiye515/trading-chart`: visible feature addition with a minor changeset; no public API or manifest changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: create, display, trigger and remove local price alerts.

## Impact

Affects chart context menu, plot rendering, chart-local state, alert manager UI, live/data updates, tests, README and a changeset.

## Non-Goals

- Server persistence, cross-device synchronization, external callbacks or browser/OS notifications.
- Alerts on indicator values, intrabar high/low touches, or historical bars that predate alert creation.
