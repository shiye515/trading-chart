# Proposal

## Why

The left toolbar's Annotation tools entry is disabled even though the chart already supports anchored, selectable drawing objects and a persistent object tree. Text notes are a useful first annotation and fit the existing time/price object model.

## What Changes

- Enable an Annotation tools menu with a Text tool.
- Clicking the price plot in Text mode opens an accessible editor; saving places the text at that UTC time and raw price. Text objects can be moved, selected, hidden, locked, edited from Object tree, removed, undone/redone and saved in chart layouts.
- Reuse the current drawing lifecycle: objects clear with the symbol/data source and retain their coordinates through chart view and price-scale changes.
- No public API, manifest or dependency changes; add a minor changeset for the published chart behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: enable text annotations and define their anchored editing and persistence behavior.

## Impact

Affects the annotation menu, drawing object model, Canvas rendering, hit testing, object tree, layout validation, drawing history, tests, README and Playground.

## Non-Goals

- Rich text, text styling controls, callouts, icons or other annotation types.
- Synchronizing annotations across chart instances or remote storage.
- Changing public component props or storage adapters.
