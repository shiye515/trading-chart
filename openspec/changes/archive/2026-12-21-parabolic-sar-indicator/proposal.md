# Proposal

## Why

The chart has price overlays and volatility bands but no trend-following stop line that adapts its acceleration as a trend extends. Parabolic SAR adds this common stop-and-reversal overlay to help visualize trend direction and potential reversals.

## What Changes

- Add built-in Parabolic SAR as a price-overlay line with configurable acceleration step and maximum.
- Define trend initialization, extreme-point updates, two-bar constraints, reversal and invalid-data recovery.
- Integrate with picker, legend, layouts and templates; update README and Playground.
- No public API or published manifest changes; package remains `@shiye515/trading-chart`. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: register and render Parabolic SAR as an overlay indicator.

## Impact

Affects indicator calculation/catalog, overlay renderer tests, root UI, README and Playground. No new dependencies or public API.

## Non-Goals

- Trading execution, alerts or position sizing.
- Alternate SAR algorithms or automatic parameter tuning.
- Changes to price-pane sizing or existing overlay studies.
