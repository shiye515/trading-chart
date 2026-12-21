# Proposal

## Why

The chart can save images and layouts, but users cannot move loaded market data into spreadsheets or research tools. Add a portable CSV export for the chart's loaded primary series.

## What Changes

- Add `Export chart data` to the plot context menu and Quick Search.
- Download all currently loaded OHLCV bars at the selected interval and session, with ISO 8601 UTC timestamps and a sanitized symbol/interval filename.
- Export source bars before chart-style transformations; while replay is active, export only bars through the replay cursor.
- `@shiye515/trading-chart`: UI behavior only, no public API, manifest or dependency changes; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: export loaded primary chart OHLCV as CSV.

## Impact

Affects a CSV/download helper, the chart-body context menu, Quick Search, export feedback, README and tests.

## Non-Goals

- Exporting indicators, comparisons, drawings or synthetic chart-style bars.
- Exporting only the visible time window or fetching additional history.
