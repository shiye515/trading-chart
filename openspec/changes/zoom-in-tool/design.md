# Design

## Context

See `proposal.md` and the component delta. The engine already supports time-window fitting, manual price ranges and dashed transient rectangle previews. Zoom in can reuse these primitives without changing chart data or adding a persistent drawing type.

## Goals / Non-Goals

**Goals:**

- Fit the selected horizontal time span and vertical raw-price span into the plot.
- Preserve the current scale mode, axis side and inversion; keep the selection out of drawings, history and layouts.
- Reuse existing mouse, touch and pinch lifecycles.

**Non-Goals:**

- Change wheel/pinch zoom or chart panning.
- Add a public API or a reusable saved zoom region.

## Decisions

1. **Add `zoomIn` to the transient drawing tool mode, not the drawing object type.** This reuses toolbar active state and tool switching, while preventing the selection from being stored in layout or drawing history. A separate navigation-mode state was rejected because it would duplicate the existing tool lifecycle.

2. **Reuse the dashed rectangle drawing preview.** The existing preview renderer clips to the price plot and uses the chart theme. A separate Canvas overlay was rejected because it would duplicate rendering and pointer cleanup logic.

3. **Map selection endpoints to time and raw price, then fit both axes.** Use the current viewport model to fit the selected time range and store the selected raw-price span as a manual range. Keep the axis mode/side/inversion unchanged. Ignore Magnet mode for this navigation gesture. A fixed zoom factor was rejected because it does not magnify the selected region.

4. **Keep Zoom in selected after a successful zoom.** This allows repeated region zooms; Escape returns to Cursor and selecting another tool clears any in-progress preview. A selection smaller than 8 CSS pixels in either dimension is ignored.

5. **Use the existing touch pinch path.** A second touch pointer cancels the transient rectangle and the existing pinch handler continues. No new touch recognizer is introduced.

No isolated scratch project has been used. The interaction will be verified by focused unit/component tests and the local Playground after implementation.

## Risks / Trade-offs

- [Risk] A selected time range can collapse to a single bar or fall outside the available viewport. → Treat an invalid fit as a no-op and clear the preview.
- [Risk] Logarithmic axes cannot represent nonpositive prices. → The existing pointer-to-price mapper rejects invalid log values; reject the zoom selection if either endpoint is invalid.
- [Trade-off] A region preview looks like a temporary rectangle. → Use the existing dashed preview styling and never commit it as a drawing.

## Migration Plan

Add no public API or dependency. Enable the left-toolbar tool, document the gesture and add a minor changeset. Rollback by disabling the button and removing the zoom-specific pointer branch; saved layouts require no migration.
