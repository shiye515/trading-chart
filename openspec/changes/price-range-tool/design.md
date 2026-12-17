# Design

## Context

See `proposal.md` and the delta spec. `Measure` currently renders one temporary overlay using `measureRange` and `formatMeasurementLabel`; drawing objects already support anchored geometry, selection, history and layout persistence. Price range should use the same metric calculation while becoming a persistent drawing object.

## Goals / Non-Goals

**Goals:**

- Make Price range a two-anchor drawing with a visible rectangle and statistics label.
- Preserve raw UTC time/price anchors through chart view, mode, style and theme changes.
- Reuse the existing drag preview, drawing history and layout code.

**Non-Goals:**

- Replace or change the temporary Measure tool.
- Add Long/Short Position, Date Range or custom target/stop settings.
- Add public props or storage APIs.

## Decisions

1. **Store Price range as a distinct two-anchor `DrawingType`.** The first and second anchors define the measured time/price interval. A separate overlay state was rejected because Price range must survive layout save/load and participate in history.

2. **Reuse `measureRange` and `formatMeasurementLabel`.** The persistent drawing derives signed price change, percentage, bars crossed and elapsed time from its raw anchors. Reimplementing these calculations in the renderer was rejected to avoid different rounding from Measure.

3. **Reuse rectangle drag lifecycle.** A drag previews the range and commits it on release; a click or selection under 8 CSS pixels in either dimension is a no-op. The existing Stay in drawing mode state controls whether the Price range tool remains active after commit.

4. **Render a directional translucent box with a compact label.** Use the theme's up/down color based on the signed price change, clip to the price plot and render the shared statistics label. `DrawingObject.style` remains the persisted outline style; no new style controls are added.

5. **Add Price range to the Prediction and measurement tools menu.** Keep Measure as its separate temporary tool; the new menu exposes Price range as the first supported persistent tool. This avoids changing the toolbar layout or conflating ephemeral and saved objects.

No isolated scratch project was used. The calculations, renderer and drag lifecycle will be verified through unit tests and the local Playground.

## Risks / Trade-offs

- [Risk] Very small drags produce unreadable boxes and labels. → Ignore selections narrower or shorter than 8 CSS pixels.
- [Risk] Relative scale modes can make a raw-price delta look different from its displayed percentage. → Compute the label from raw prices and draw the anchors through the current price scale.
- [Risk] Older package versions may reject layouts containing the new drawing type. → New versions continue loading existing layouts; old clients may reject layouts with unknown additive drawing types.

## Migration Plan

No public API or dependency changes. Add Price range to the toolbar menu, persist it as a drawing object, document it and add a minor changeset. Existing layouts need no migration.
