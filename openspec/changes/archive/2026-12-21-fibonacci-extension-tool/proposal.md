# Proposal

## Why

Fibonacci retracement marks the pullback inside a two-point swing, but users also need projected target levels after a retracement. Trend-Based Fibonacci Extension uses the impulse's first two points and a third pullback point to visualize those targets.

## What Changes

- Add **Trend-Based Fib Extension** as a drawing tool alongside Fibonacci retracement.
- Use three UTC/raw-price anchors: impulse start, impulse end and pullback end. Project standard extension ratios from the third anchor in the impulse direction.
- Render configurable-independent default horizontal levels and labels through the visible plot; support anchor editing, body movement, history, layout and symbol/data-source cleanup.
- Preserve Fibonacci retracement behavior. No public API or dependency changes; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: provide Trend-Based Fibonacci Extension drawing and three-anchor lifecycle.

## Impact

Affects drawing types, Fibonacci calculation helpers, toolbar, renderer, hit testing, layout validation, root/unit tests, README and Playground. No published API change.

## Non-Goals

- Replacing Fibonacci retracement or its per-level editor.
- Account P&L, backtesting or automatic swing detection.
- New public configuration for extension ratios in the first iteration.
