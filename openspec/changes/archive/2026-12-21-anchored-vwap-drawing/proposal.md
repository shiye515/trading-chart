# Proposal

## Why

A regular VWAP is anchored to a session boundary. Traders also need to measure volume-weighted price from a manually chosen bar, such as a swing low or a news event, and keep that reference visible as they navigate the chart.

## What Changes

- Add an **Anchored VWAP** one-click drawing to Prediction and measurement tools.
- Starting at the selected bar, accumulate typical price (`(high + low + close) / 3`) weighted by non-negative volume through the latest loaded bar; render the curve and latest-value label.
- Keep the UTC anchor editable and preserve the drawing through history, layout and chart-object lifecycle.
- No public API, manifest or dependency changes; add a minor changeset. The package remains `@shiye515/trading-chart`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: expose Anchored VWAP and define its calculation, rendering and drawing lifecycle.

## Impact

Affects drawing type, cumulative VWAP helper, renderer/hit testing, prediction menu, chart interaction, layout validation, tests, README and Playground. No public API change.

## Non-Goals

- Session-reset VWAP indicator or changes to existing indicators.
- Standard-deviation bands, custom price sources or account P&L.
- Changing datafeed semantics or introducing new dependencies.
