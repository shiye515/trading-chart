# Proposal

## Why

When several indicators use separate panes, each pane currently receives the same height. This can leave an important oscillator cramped while less-used panes take too much room. Users need direct control over the vertical space in a chart.

## What Changes

- Add accessible horizontal separators between the price pane and indicator panes, and between adjacent indicator panes.
- Allow pointer dragging and ArrowUp/ArrowDown to resize adjacent panes while keeping the price plot at least 120 CSS pixels tall and each indicator pane between 48 and 140 CSS pixels.
- Preserve proportional pane heights when the chart container resizes, and store them in saved chart layouts. Old layouts without pane sizes remain valid.
- `@shiye515/trading-chart`: interactive library behavior changes; add a minor changeset. No new public prop or dependency.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: resize and persist separate indicator pane heights.

## Impact

Affects indicator pane geometry, `TradingChart` controls, chart layout serialization, styles and tests. No dependencies.

## Non-Goals

- Resizing price-axis width, changing indicator scales, or changing the chart time view.
- Touch-specific resizing gestures.
