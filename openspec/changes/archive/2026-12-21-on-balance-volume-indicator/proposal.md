# Proposal

## Why

The chart offers per-bar volume and a money-flow oscillator, but no cumulative view of whether volume confirms the direction of closing-price changes. On-Balance Volume (OBV) adds this common volume trend line in a synchronized pane.

## What Changes

- Add built-in **On-Balance Volume** with no input parameters and a separate-pane line.
- Add volume on higher closes, subtract it on lower closes, and hold the total on equal closes.
- Define the zero baseline and recovery after invalid close or volume; integrate with picker, legend, layouts and templates.
- No public API or published manifest change; package remains `@shiye515/trading-chart`. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add built-in OBV registration, calculation and separate-pane rendering.

## Impact

Affects indicator calculation, catalog, renderer, tests, README and Playground. No new dependency or public API.

## Non-Goals

- OBV averages, signals, alerts, scans or trade execution.
- Changes to the existing Volume histogram or MFI.
- Additional inputs, public exports or pane-sizing changes.
