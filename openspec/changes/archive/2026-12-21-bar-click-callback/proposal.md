# Proposal

## Why

`TradingChart` reports hovered-bar data but offers no callback for a deliberate bar selection. A React host cannot open a detail panel or coordinate an external action from the selected chart point without reimplementing its pointer and scale mapping.

## What Changes

- Add optional `onBarClick` with a `BarClickEvent` containing UTC millisecond `time`, the raw primary `bar` and the original price when available.
- Report completed primary clicks/taps in Cursor mode; do not report drags, axis actions, drawing interactions or Bar Replay start selection. Indicator-pane clicks report `price: null`; Replay data remains limited to its cursor.
- Export `BarClickEvent` through ESM and CommonJS declarations.
- `@shiye515/trading-chart`: public API change with a minor changeset; no manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: report a deliberate click on a primary chart point.
- `packaging/npm-package`: expose the click callback and event type declarations.

## Impact

Affects pointer gesture tracking, `TradingChart` props, public type barrels, unit and package type tests, README and a changeset.

## Non-Goals

- Placing orders, changing chart selection state or replacing drawing/context-menu interactions.
- Returning indicator series values or synchronizing clicks to sibling panels.
