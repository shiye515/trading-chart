# Proposal

## Why

The main price plot always paints its volume histogram, even though the separate Volume study can be added independently. Users need to hide the plot overlay when it competes with price bars or other overlays, while keeping the legend volume field and Volume study independent.

## What Changes

- Add a `Show volume bars in price plot` checkbox to Settings > Status line, defaulting to on.
- Persist the option in chart layouts; older layouts without the field load with the default on.
- Skip only the translucent main-price-pane volume histogram when disabled. Keep the legend's Show volume option and the separate Volume study unchanged.
- Package `@shiye515/trading-chart`: no public API or manifest changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: control visibility of the main price-pane volume overlay independently from legend values and the separate Volume study.

## Impact

Affects chart settings, main renderer input, layout serialization/backward-compatible parsing, tests and README. No dependency, package API or changeset change is required.

## Non-Goals

- Changing the default volume rendering, colors, height or scale.
- Hiding the legend volume field or the separate Volume indicator pane.
