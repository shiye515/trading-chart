# Proposal

## Why

The indicator catalog includes price-only momentum and range studies, but lacks a volume-weighted oscillator that shows whether buying or selling pressure dominates recent bars. Money Flow Index (MFI) combines Typical Price direction with traded volume in a bounded pane.

## What Changes

- Add built-in MFI with configurable period (default 14) and a separate 0–100 line pane.
- Calculate volume-weighted Typical Price flow, classify it by Typical Price direction, and define warm-up, gaps and zero-flow behavior.
- Draw 20/80 guides and integrate MFI with picker, legend, layouts and templates.
- No public API or published manifest changes; package remains `@shiye515/trading-chart`. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add MFI to the built-in indicator catalog, calculation and pane display.

## Impact

Affects indicator calculation, pane rendering, registry/tests, README and Playground. No new dependency or public API.

## Non-Goals

- MFI signals, alerts, scans or trade execution.
- Configurable price source, smoothing type or guide levels.
- Changes to other indicators or pane sizing.
