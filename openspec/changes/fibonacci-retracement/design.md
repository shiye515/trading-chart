# Design

## Context

See `proposal.md` for the opportunity and `specs/components/trading-chart/spec.md` for observable behavior. The existing drawing model stores two time/price anchors and a style for each object; render and hit-test paths switch on a four-value internal drawing type. Layout serialization validates drawing types and anchor counts. Quick Search uses an explicit local command catalog. Completed changes also provide Object Tree, saved layouts and Quick Search; the new design must preserve those behaviors.

The public demo accessibility tree confirms a direct Fib retracement toolbar button and a separate Gann/Fibonacci tools menu. The live AAPL chart returned empty OHLC values, so its canvas-level default lines and object settings could not be inspected. The official [Fib Retracement support guide](https://www.tradingview.com/support/solutions/43000518158-fib-retracement/) describes two extreme anchors, 24 configurable levels and key ratios; the exact v32 visible/color preset remains unverified. The proposal uses the common seven-level preset recorded in the spec and calls for a visual comparison during manual acceptance. Reference screenshot: `fib-default-reference.png`.

## Goals / Non-Goals

**Goals:**

- Add Fibonacci retracement as one drawing object with two anchors and up to 24 per-object level settings.
- Reuse the drawing lifecycle, Object Tree, Quick Search and layout storage while keeping all level edits local to the selected object.
- Preserve existing drawing and layout behavior without a public API or dependency change.

**Non-Goals:**

- Other Fibonacci/Gann tools, level fills, extend-left/right controls, public drawing configuration APIs, and editing the generic line style of existing drawings.
- Implementing other disabled drawing tools or Undo/Redo history.

## Decisions

1. **Add a dedicated drawing type with per-object levels.** Use an internal `fibRetracement` drawing type and store its level array alongside its two anchors. This lets each saved object retain independent settings and keeps the existing drawing handle model. A collection of separate horizontal-line objects was rejected because it would lose grouping, two-anchor editing, and one-row Object Tree behavior.

2. **Use one ratio calculation in the active price coordinates.** The first anchor is the 100% endpoint and the second is 0%; the default ratios are `0`, `0.236`, `0.382`, `0.5`, `0.618`, `0.786`, and `1`. Regular, percent and indexed scales interpolate linearly; log scale interpolates in log-price coordinates for positive anchors. Levels span the two anchor times, and labels show the ratio plus the current level price. Ratios below 0 or above 1 extrapolate by the same formula. The exact v32 default preset remains unverified and will be compared in manual acceptance.

3. **Keep configuration in the Object Tree.** Selecting Settings on a Fib row reveals an inline editor region inside the existing Object Tree dialog. Each row edits coefficient, visibility, label text and color; an empty label uses the ratio label and an unset color inherits the drawing object's color. Users can add/remove levels up to 24 and restore defaults. This avoids a nested modal, which would conflict with the chart's one-dialog-at-a-time and focus-return behavior. A separate modal or chart-wide settings tab was rejected because these settings belong to one drawing.

4. **Persist levels with the drawing object.** Serialize the per-object level array in the existing layout content. Keep schema version 1: old layouts containing the four existing drawing types remain unchanged, while a Fib object without level data uses the documented default preset. Reject malformed level arrays through the existing layout validation path so a failed layout load leaves the current chart intact. Older package versions may reject the new drawing type, consistent with existing behavior for unsupported saved drawing types.

5. **Use the existing Canvas renderer and local command catalog.** Draw only visible level segments and labels in the chart's overlay canvas; hit-testing checks visible level lines and the two existing endpoint handles. A line hit selects the grouped Fib object. Add one Quick Search drawing command that only selects the tool. No external charting or geometry package is needed.

## Risks / Trade-offs

- [Risk] A large number of visible levels can obscure bars. → Limit each object to 24 levels, allow per-level visibility/color, and keep the default preset to seven common ratios.
- [Risk] The indexed v32 demo's exact initial level/color preset is not available from the accessible docs tree. → Record the chosen preset explicitly and compare the initial drawing against the demo during implementation acceptance.
- [Risk] Invalid saved level data could partially alter the chart. → Validate the entire Fib configuration before applying a layout and retain the current chart state on failure.

## Migration Plan

No source-data or public API migration is required. Existing layouts with trend lines, horizontal lines, rays and rectangles remain readable. The new parser supplies the default preset only when a Fib object lacks its optional level array; all new Fib level settings are included in subsequent saves.
