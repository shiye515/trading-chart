# Proposal

## Why

The chart offers a basic measure of volatility through Bollinger Bands, but users also need a directional-neutral range measure that accounts for gaps between bars. Average True Range (ATR) provides this common volatility reference in its own synchronized pane.

## What Changes

- Add built-in **Average True Range** with one configurable period (default 14) and a separate-pane line plot.
- Calculate True Range from high-low and the prior close gaps; use Wilder smoothing after a full initial period.
- Define first-bar, warm-up, invalid-data and gap recovery behavior; integrate with picker, legend, layouts and templates.
- No public API or manifest change; package remains `@shiye515/trading-chart`. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: register and render the built-in Average True Range indicator.

## Impact

Affects indicator calculation/catalog, tests, README and Playground. No new dependency, API prop or package export.

## Non-Goals

- ATR bands, stops, alerts or trade sizing.
- Replacing Bollinger Bands or changing other indicator behavior.
- Additional smoothing methods or configurable price sources.
