# Design

## Context

See `proposal.md` and the component delta. Trend line, Ray and other line types use two raw-price/time anchors projected into current plot coordinates. The renderer clips drawings to the plot, and the hit-test module shares segment geometry with the editor.

## Goals / Non-Goals

**Goals:**

- Add `extendedLine` as a two-anchor line type.
- Extend the line in both screen directions to the visible plot edges while preserving endpoint handles and object movement.
- Treat equal-time anchors as a vertical extension.

**Non-Goals:**

- Changing Trend line or Ray projection.
- Extending into the price/time axes, adding arrows, labels or line-style settings.

## Decisions

1. **Keep the existing two time/raw-price anchors.** Project both anchors through the active scale, then extend the resulting screen-space segment to the plot's left and right x edges. A screen-space line keeps the visible line collinear with its handles in both regular and logarithmic views; the stored values remain raw prices. Computing a separate price interpolation model was rejected because it would make the visual slope differ from the rendered anchor segment under nonlinear scales.

2. **Use the plot bounds for rendering and hit testing.** The path endpoints are the intersection with the two vertical plot boundaries and remain clipped to the price plot. Hit testing uses that same projected segment. A mathematically infinite path and axis-inclusive extension were rejected because they complicate clipping without adding visible value.

3. **Treat zero horizontal span as a vertical line.** If projected anchor x values are effectively equal, extend vertically between plot top and bottom at their shared x. This avoids division by zero and yields a visible line through both anchors.

4. **Reuse the existing two-click, edit and layout infrastructure.** The type uses the default two-anchor validation, endpoint handles and body move. A separate projection/anchor schema was rejected as unnecessary.

No separate downstream consumer project is required. Unit tests and the repository Playground will verify behavior; the existing package suite validates the built package.

## Risks / Trade-offs

- [Risk] Very small horizontal delta can amplify the slope and produce off-screen intersection values. → Use a near-zero threshold and rely on plot clipping; keep finite checks for projected endpoints.
- [Trade-off] The projected slope is screen-space based on the active scale. → Use the same projected anchor points as the existing line renderer so the line stays visually collinear with its handles.

## Migration Plan

Add the drawing type, menu entry, bidirectional projection, matching hit testing, tests, README and a minor changeset. Existing layouts require no migration.
