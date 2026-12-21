# Proposal

## Why

Cumulative volume indicators such as OBV and Accumulation/Distribution Line weight volume by direction or close location, but not by the size of the close-to-close price change. Price Volume Trend (PVT) adds that percentage sensitivity while retaining a cumulative signed series.

## What Changes

- Add built-in PVT with no configurable inputs.
- Accumulate `previousPVT + volume × (close - previousClose) / previousClose`, starting at zero; specify invalid and zero-reference handling, recovery and overflow reset.
- Display a single signed line in a separate pane with a zero baseline.
- Integrate with picker, layouts/templates, README and Playground.
- Package: `@shiye515/trading-chart`; no public props or manifest changes. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add PVT calculation and separate-pane behavior to built-in indicators.

## Impact

Affects indicator calculation/catalog, root and package tests, README and Playground. No new dependencies.

## Non-Goals

- Session VWAP or rolling VWMA.
- Signal smoothing, alerts, crossovers or strategies.
- Changes to OBV or Accumulation/Distribution Line.
