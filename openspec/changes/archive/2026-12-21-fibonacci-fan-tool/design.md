# Design

## Context

See proposal and Fibonacci Fan delta. The drawing model already stores raw UTC/time-price anchors, the toolbar has direct Fibonacci buttons, and existing Fibonacci helpers interpolate according to the active price-scale mode.

## Goals / Non-Goals

**Goals:**

- Add a two-anchor fan with fixed 38.2%, 50% and 61.8% rays.
- Extend each ray from the origin through a projected point at the second anchor time toward the corresponding horizontal plot edge.
- Reuse the active scale's linear or logarithmic interpolation, draw labels, and support selection, editing, history and layout persistence.

**Non-Goals:**

- Automatic pattern detection.
- Configurable ratios or per-ray styles.
- Retracement levels, arcs or time zones.

## Decisions

1. **Use a dedicated geometry helper.** Calculate target prices from the two raw-price anchors with the existing Fibonacci interpolation helper. Convert them to screen points through the shared drawing coordinates, then extend rays toward the endpoint's time direction. Use the same calculated paths for rendering and hit testing to prevent visual/interaction drift.

2. **Keep the fan a normal two-anchor drawing.** The existing two-click placement, endpoint handles, object movement and history model apply; only the rendering and hit paths are specialized.

3. **Add direct and searchable entry points.** Place Fibonacci Fan beside the existing Fibonacci retracement and extension buttons and expose it through Quick Search.

## Risks / Trade-offs

- [Risk] Rays can project outside the visible vertical price range. → Clip to the plot canvas and keep labels at the projected edge.
- [Risk] Fan slopes vary with price-scale mode. → Interpolate in raw price for linear/relative modes and geometrically in log mode before mapping to screen coordinates.
- [Trade-off] Ratios are fixed. → Start with the standard three retracement ratios and consider editable levels separately.

## Migration Plan

Extend the drawing type, add the fan geometry and shared renderer/hit-test paths, then wire toolbar, Quick Search and layout validation. Add focused drawing tests, README guidance and a minor changeset; verify in the Playground and run `pnpm check`. No existing layout migration is needed because older layouts contain no `fibonacciFan` objects.
