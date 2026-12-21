# Proposal

## Why

The indicator catalog has volatility and bounded momentum tools, but no oscillator measuring how far Typical Price deviates from its recent mean relative to average deviation. Commodity Channel Index (CCI) adds that common momentum view in a synchronized pane.

## What Changes

- Add a built-in CCI with configurable period, default 20, and a separate-pane line.
- Define Typical Price, period mean deviation, the 0.015 normalization constant, warm-up, flat-window and invalid-bar behavior.
- Show ±100 reference guides and integrate CCI with picker, legend, layouts and templates.
- No public API or published manifest changes; package remains `@shiye515/trading-chart`. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: register and render the built-in Commodity Channel Index.

## Impact

Affects indicator calculation/renderer/catalog, tests, README and Playground. No dependency or public API change.

## Non-Goals

- CCI alerts, scans, strategies or trade signals.
- Configurable typical-price source, normalization constant or smoothing method.
- Changes to existing indicators or pane sizing.
