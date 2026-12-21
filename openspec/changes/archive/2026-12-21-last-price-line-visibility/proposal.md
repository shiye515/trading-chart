# Proposal

## Why

The latest-close guide and its colored price-axis tag are always rendered. Users who want a cleaner price plot cannot hide these guides without losing the latest price from the legend.

## What Changes

- Add a `Show last price line` checkbox to Settings > Scales, defaulting to on.
- When disabled, hide the horizontal latest-close guide and its price-axis tag while preserving the latest price and change values in the legend.
- Persist the preference in chart layouts; older layouts without the field load with the guide enabled.
- Package `@shiye515/trading-chart`: no public API or manifest changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: control visibility of the latest-close line and axis tag independently from legend values.

## Impact

Affects Scales settings, main renderer, layout serialization/backward-compatible parsing, tests and README. No dependency, package API or changeset change is required.

## Non-Goals

- Hiding the legend's latest price or changing its formatting.
- Configuring line color, style or width.
