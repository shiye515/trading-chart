# Proposal

## Why

The drawing toolbar supports Parallel Channel but lacks Andrews' Pitchfork, a common three-pivot tool for visualizing a median trend and two parallel boundaries.

## What Changes

- Add Andrews' Pitchfork under Geometric shapes with three UTC/time-price anchors.
- Draw a forward median ray from the first anchor through the midpoint of anchors two and three, plus parallel forward boundary rays from anchors two and three, clipped to the plot.
- Reuse preview, editing, history, object tree and layout persistence.
- Package `@shiye515/trading-chart`: no new props or manifest fields; add a minor changeset for the new drawing tool.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add Andrews' Pitchfork drawing behavior.

## Impact

Affects DrawingType, geometric drawing menu, line clipping/renderer/hit test, layout validation, README and tests. No new dependencies.

## Non-Goals

- Automatic pivot selection or trend analysis.
- Price targets, fills, pitchfork variants or configurable line extensions.
