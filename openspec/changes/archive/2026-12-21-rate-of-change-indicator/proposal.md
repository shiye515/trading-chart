# Proposal

## Why

The indicator catalog has several line studies but lacks a direct percentage measure of how the current close compares with a close from a configurable number of bars ago. Rate of Change (ROC) provides a clear, zero-centered momentum view in a synchronized pane.

## What Changes

- Add built-in ROC with configurable period (default 12) and a separate-pane line.
- Define percent-change formula, warm-up, invalid and zero-reference behavior; draw a zero baseline.
- Integrate ROC with picker, legend, layout persistence, README and Playground.
- No public API or published manifest changes; package remains `@shiye515/trading-chart`. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: register and render Rate of Change as a built-in indicator.

## Impact

Affects built-in indicator calculation/catalog and pane rendering, tests, README and Playground. No new dependency, public API prop or package export.

## Non-Goals

- Smoothing, alerts, scanning or trading signals.
- Normalized or log-return calculation.
- Changes to existing indicators or pane sizing.
