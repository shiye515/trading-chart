# Proposal

## Why

Horizontal line spans the entire price plot, while the diagonal Ray follows a two-point slope. Users also need a price level that begins at a chosen bar and extends only to the right.

## What Changes

- Add **Horizontal Ray** to the Trend line tools menu.
- Create it with one UTC/raw-price anchor and draw a horizontal segment from that bar to the visible right plot edge.
- Support selection, anchor/body movement, lock/hide, history, layout and chart lifecycle using existing drawing state.
- No public API or dependency changes; package remains `@shiye515/trading-chart`. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: provide Horizontal Ray in the line tools menu and define its one-anchor behavior.

## Impact

Affects drawing types, renderer, hit testing, line menu, layout validation, tests, README and Playground. No public API change.

## Non-Goals

- Changing Horizontal line or diagonal Ray behavior.
- Alerts, price-axis labels or multiple rays per object.
- New dependencies or public API props.
