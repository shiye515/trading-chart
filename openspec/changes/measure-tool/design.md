# Design

## Context

See `proposal.md` and `specs/components/trading-chart/spec.md`. `LeftToolbar` already renders a disabled `Measure` button. `DrawingState.tool` controls pointer routing, drawing anchors use UTC time and raw price, and the overlay canvas currently paints crosshair lines and axis tags. Measurements must remain transient so they do not enter drawing history or layout serialization.

## Goals / Non-Goals

**Goals:**

- Reuse the chart's current time/price mapping for measurements and reproject them after pan, zoom, and resize.
- Keep only one measurement per chart and expose a predictable drag, pin, replace, and cancel lifecycle.
- Derive readouts from raw anchor prices, actual primary bars, elapsed UTC time, and optional symbol tick metadata.

**Non-Goals:**

- Add persistent measurement objects, style controls, or measurement history.
- Enable the larger Prediction and measurement tools group (date range, price range, positions, forecasts).

## Decisions

1. **Keep measurement outside `DrawingObject`.** Store one `{ start, end, dragging }` measurement in a ref. Existing drawing history and layout serialization operate on committed drawing objects; representing a ruler as a drawing would accidentally make a temporary analysis gesture undoable or persistent. The trade-off is that measurements are intentionally lost on remount.

2. **Use existing data anchors, not pixel coordinates.** Capture endpoints through the same pointer-to-anchor conversion used by drawings. Rendering converts those UTC timestamps and raw prices through the current scene; pan, zoom, price-scale changes, and resize therefore preserve the measured locations. A DOM overlay was rejected because it would need a second coordinate and clipping system.

3. **Render on the interactive Canvas layer.** Extend the overlay renderer to paint the shaded range, connector, endpoint marks and clamped readout. Draw the measurement before the crosshair so existing crosshair tags remain visible. The overlay must render a pinned measurement even when no crosshair is active.

4. **Make the Measure button a toggle.** Selecting Measure enters ruler mode; selecting it again returns to Cursor. Pointer-down starts a new measurement, pointer movement updates its second anchor, and pointer-up pins it. A new drag replaces the previous one. Escape clears the measurement and returns to Cursor; selecting any other tool clears it. Pinch cancels only an in-progress touch measurement.

5. **Calculate statistics from primary chart data.** Price difference is `end.price - start.price`; percent is computed only when the start price is positive. Bar distance comes from the nearest primary-bar indices at the endpoints, while elapsed time uses their UTC timestamp difference. Tick distance is shown only when `minMove` and `priceScale` are both available. This avoids fabricating tick precision for static data without symbol metadata.

## Risks / Trade-offs

- [Risk] The readout can run past chart edges. → Clamp its panel to the plot bounds and test endpoints near each edge.
- [Risk] Bars may be absent between endpoint times. → Count existing primary bars between the nearest endpoint indices; derive elapsed time independently from UTC anchors.
- [Trade-off] The tool supports one transient measurement at a time. This keeps the interaction separate from saved annotations and matches the standalone ruler entry point.

## Migration Plan

No public API or persisted layout changes. Enable the existing toolbar button and add a minor changeset for the user-visible feature.
