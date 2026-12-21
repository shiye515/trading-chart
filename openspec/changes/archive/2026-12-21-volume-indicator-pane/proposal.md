# Proposal

## Why

The chart currently shows volume only as a small overlay at the bottom of the price pane. Users also need a dedicated volume study with its own scale and pane to inspect bar-by-bar activity independently.

## What Changes

- Add a built-in **Volume** indicator in a separate pane, drawing one histogram bar per source bar.
- Color bars by source OHLC direction (up/equal close versus down close) and use raw aggregate volume as height.
- Keep the existing price-pane volume overlay unchanged; no public API or manifest change. Package remains `@shiye515/trading-chart`; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: register Volume as a built-in indicator and specify its separate-pane display and calculation behavior.

## Impact

Affects built-in indicator definitions, registry expectations, separate-pane renderer tests, documentation and Playground. No new dependency or public API change.

## Non-Goals

- Changing the existing volume overlay or adding volume profile/oscillators.
- Period inputs, average-volume lines or custom colors in this change.
- Changes to package exports or datafeed behavior.
