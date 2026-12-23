# Design

## Context

See proposal.md for motivation and the spec delta for the observable contract. Existing Fibonacci Fan uses two UTC/raw-price anchors and shared path geometry; chart x positions map source-bar indices and the active `PriceScale` handles regular, relative and log modes.

## Goals / Non-Goals

**Goals:**

- Project nine conventional Gann ratios from an origin and a 1x1 calibration point.
- Keep the rays aligned with the current source-bar and price-axis mappings.
- Use the existing two-anchor drawing workflow and object lifecycle.

**Non-Goals:**

- Persisting derived angle coordinates or exposing new public types.
- User-editable angle lists, alternate calibration modes or other Gann tools.

## Decisions

1. **Calibrate 1x1 from the second anchor.** Map both anchor times to fractional source-bar indices. Let `dIndex` be the positive index difference and `dPrice` the transformed price difference. For angle slope multiplier `r`, the projected value at index `i` is `originValue + (dPrice / dIndex) × r × (i - originIndex)`. Thus 1x1 crosses the second anchor. A single-origin tool with a fixed unit was rejected because price units differ by symbol and the unit would require an arbitrary setting.

2. **Use standard ratios with explicit ratio labels.** Store numeric slopes `[1/8, 1/4, 1/3, 1/2, 1, 2, 3, 4, 8]` and display them as `1x8` through `8x1`. Angle-in-degrees projection was rejected because it depends on plot dimensions and would not preserve the price/time ratios when the viewport changes.

3. **Calculate in transformed price space.** Regular, percent and indexed price scales use raw-price distance; log mode uses `log(price)`. Convert each right-edge target back to raw price and position it through the shared price scale. This preserves a calibrated ratio when users pan, zoom or change price mode. Invalid/non-finite targets are omitted.

4. **Derive rays from anchors on every render.** Add a helper that returns ratio, target price and origin-to-right-edge path for each valid angle. Renderer and hit-testing consume the same paths. Calculate the origin x from its source-bar index even when it has been panned offscreen, so visible ray portions remain drawn and selectable. Save only the two anchors, not derived paths.

5. **Reuse the generic two-anchor drawing flow.** Add internal `gannFan` DrawingType support, an in-house Gann Fan vector icon, toolbar activation, Quick Search command and Object Tree label. Do not add it to the multi-anchor workflow. The behavior is shipped in the npm component, so add a minor changeset; no dependency or public type changes are needed.

## Risks / Trade-offs

- [Risk] Changing interval changes the number of source bars between two fixed UTC anchors. → Recalculate the slope in the new bar-index space while keeping both anchors fixed.
- [Risk] Large ratios can project outside the visible price range or overflow. → Clip to the plot and omit non-finite price targets.
- [Risk] Log scale cannot map non-positive anchor prices. → Reject that calibration without committing the object.
- [Trade-off] Users cannot set a separate price-per-bar unit. → The second anchor defines the local 1x1 calibration, giving every fan a visible and reproducible unit.

## Migration Plan

Implement and unit-test the Gann geometry helper, wire it into drawing state, toolbar, renderer, hit-testing, Quick Search and layout validation, then add chart/UI tests, README text and a minor changeset. Run `pnpm check`, sync main specs, validate and archive the change before starting another. A scratch consumer project has not been run; the tool adds no public type or prop.
