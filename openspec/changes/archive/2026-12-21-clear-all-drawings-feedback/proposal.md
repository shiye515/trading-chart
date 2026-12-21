# Proposal

## Why

The clear-all toolbar button uses the generic “not available yet” hint when the chart has no drawings. Its callback also leaves transient drawing previews untouched, unlike the context-menu and Quick Search paths.

## What Changes

- Explain that clear-all is disabled because there are no drawing objects.
- Reuse one clear action across the toolbar, chart context menu and Quick Search; clear objects, selection and pending previews, then redraw while retaining undo history.
- Add regression tests and a patch changeset for `@shiye515/trading-chart`; no public props or manifest fields change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: clarify clear-all drawing feedback and cleanup behavior.

## Impact

Affects the clear-drawings callback, left-toolbar tooltip, chart tests and package changeset. No new dependencies.

## Non-Goals

- Changing the object tree’s delete-one-object action.
- Changing lock/hide semantics or clearing drawing history.
- Adding new drawing types.
