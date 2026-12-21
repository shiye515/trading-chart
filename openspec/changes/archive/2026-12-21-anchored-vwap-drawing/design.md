# Design

## Context

See `proposal.md` and the component delta. Bars expose OHLCV; drawing objects store UTC time and raw price anchors. The existing indicator framework has no VWAP or Anchored VWAP, so this feature belongs to drawings and must remain distinct from a session-reset indicator.

## Goals / Non-Goals

**Goals:**

- Add a persistent, one-anchor Anchored VWAP drawing.
- Compute cumulative typical price weighted by positive finite volume from the snapped anchor bar through current loaded bars.
- Render an editable curve, anchor handle and latest-value label across current regular/log scale behavior.
- Recalculate from the current chart bars and preserve drawing history/layout/lifecycle.

**Non-Goals:**

- Session reset, bands/deviation envelopes or a standalone indicator instance.
- A custom OHLC source, external input or public API prop.
- Standard VWAP indicator changes or new dependencies.

## Decisions

1. **Use the nearest bar's UTC time and close as the stored anchor.** Both clicking and moving the anchor/body snap to the nearest bar; its close positions the visible handle, while calculation uses HLC3. A fractional-time or arbitrary-price anchor was rejected because VWAP starts from a bar and should remain visually tied to it.

2. **Calculate from the anchor index using current chart bars.** For each valid bar, add `HLC3 * volume` and `volume`; publish the cumulative quotient. Skip non-finite OHLC and non-positive/non-finite volume. Continue the previous cumulative value across skipped bars once a denominator exists. Recompute on data/interval/session changes rather than preserving stale cached values. This follows the chart's currently aggregated and filtered bar set; a session reset was rejected because it would turn the drawing into a different session-VWAP indicator.

3. **Render as a clipped price-space polyline from the anchor through the latest available bar.** Map each cumulative point through the active price scale so log/regular modes work consistently; labels display the latest finite value. A single horizontal level was rejected because it would hide the time-varying cumulative path.

4. **Hit-test the line segments and snap both handle/body movement to bars.** Vertical pointer movement does not alter the anchor's displayed close. Generic two-dimensional price anchor movement was rejected because only the time/bar index determines the VWAP start.

5. **Use the existing drawing-object lifecycle and a Prediction and measurement menu entry.** The object stores one standard anchor and style; existing history/layout data shape is sufficient. No separate indicator state or extension fields are required.

No scratch implementation has been run during planning. The implementation tasks will verify the cumulative math with unit tests, then renderer/root tests and local Playground behavior.

## Risks / Trade-offs

- [Risk] VWAP can differ when the chart interval or session filter changes. → Recompute from the current chart bars and document this behavior.
- [Risk] Zero-volume bars can create a zero denominator. → Skip them and suppress output until cumulative volume is positive.
- [Trade-off] Snapping to bars limits anchors to bar starts. → This matches volume aggregation and makes the start unambiguous.

## Migration Plan

Add the drawing type, cumulative helper, renderer/hit testing, one-click menu interaction, tests, README and minor changeset. Existing layouts require no migration.
