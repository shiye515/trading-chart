# Proposal

## Why

The left toolbar's Icons control is disabled, leaving users without a lightweight way to annotate specific market events directly on the chart. A small set of native geometric markers can use the existing anchored drawing lifecycle without external assets.

## What Changes

- Enable an Icons menu with Star, Flag, Circle and Arrow marker tools, drawn from original Canvas geometry.
- Selecting a marker and clicking the price plot places it at one UTC time/raw-price anchor. Markers can be selected, moved, hidden, locked, removed, undone/redone and saved in chart layouts; Stay in drawing mode controls repeated placement.
- Reuse current drawing lifecycle and object-tree state. No image downloads, external icons or TradingView assets.
- No public API, manifest or dependency changes; add a minor changeset for the published chart behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: enable the Icons menu and define single-anchor marker behavior and lifecycle.

## Impact

Affects the left toolbar menu, drawing types, Canvas renderer, hit testing, layout validation, Object tree, tests, README and Playground.

## Non-Goals

- Emoji picker, custom image upload, user-defined icon packs or per-marker style controls.
- Patterns, callouts or other annotation types.
- Changing public component props or storage adapters.
