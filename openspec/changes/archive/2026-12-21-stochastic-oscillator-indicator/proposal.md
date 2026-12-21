# Proposal

## Why

The chart includes trend, volatility and volume tools, but it lacks a bounded momentum oscillator for comparing the close with its recent high/low range. Stochastic Oscillator adds the common `%K` and `%D` study in a synchronized pane.

## What Changes

- Add a built-in **Stochastic Oscillator** with `%K` and `%D` lines in a separate pane.
- Provide configurable lookback, `%K` smoothing and `%D` smoothing inputs, defaulting to 14/3/3.
- Define warm-up, invalid-bar and flat-range behavior, and include the study in the picker, legend, pane layout and templates.
- No public API or manifest changes; package remains `@shiye515/trading-chart`. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add Stochastic Oscillator to built-in indicator registration, calculation and separate-pane display.

## Impact

Affects built-in calculation, indicator registry expectations, picker/renderer/root tests, README and Playground. No dependency or public API change.

## Non-Goals

- Stochastic RSI, alerts or strategy/backtest behavior.
- Changes to existing indicator formulas or pane sizing.
- Public props, package exports or new dependencies.
