# Design

## Context

See proposal.md for motivation and the spec delta for observable behavior. Existing Fibonacci Arcs and Circles derive screen-space paths from two raw anchors and the active chart mapping; the Spiral uses the same projection inputs but needs a continuously turning growth curve.

## Goals / Non-Goals

**Goals:**

- Project a clockwise logarithmic spiral from a center and initial-radius point.
- Scale radius by the golden ratio on each quarter-turn.
- Share sampled geometry between drawing and hit-testing and keep work bounded to a fixed number of turns.

**Non-Goals:**

- User-configurable direction, growth ratio, turn count, line style or templates.
- Public API or dependency changes.

## Decisions

1. **Use the second screen-space anchor as the spiral's initial point.** Map both UTC/raw-price anchors through source-bar position and active price scale. The first point is the center; the vector to the second determines the start angle and initial radius. This reuses the established Arcs/Circles coordinate behavior. Data-space circles were rejected because time and price have different units.

2. **Use a logarithmic spiral with quarter-turn golden-ratio growth.** In screen coordinates, let `theta0` be the angle from center to anchor 2 and `r0` its distance. For clockwise angular progress `u >= 0`, use `r(u) = r0 × phi^(2u/pi)`, where `phi = (1 + sqrt(5)) / 2`, and position `(cx + r cos(theta0 + u), cy + r sin(theta0 + u))`. This makes each quarter turn multiply radius by phi. A linear Archimedean spiral was rejected because its radius grows by a constant amount, not a constant ratio. Draw four turns, matching the finite spiral extent planned for the initial view; clip to the price plot.

3. **Share sampled points for rendering and hit-testing.** Derive points at a bounded angular step (at least 48 samples per turn), plus the two handles. Renderer and hit-testing use identical line segments; recompute from raw anchors after pan, zoom, interval or price-scale changes. Four turns cap total segments at 192, so a canvas path remains modest.

4. **Reuse the two-anchor drawing lifecycle.** Add internal `fibonacciSpiral` type support, a native vector icon, toolbar/Quick Search registration, Object Tree label and layout validation. Do not add it to the package's public API or dependencies; add a minor changeset for the user-visible tool.

## Risks / Trade-offs

- [Risk] A spiral can extend beyond the visible plot. → Clip at the plot and retain visible segments for hit-testing.
- [Risk] A zero or invalid initial radius has no well-defined orientation. → Reject coincident/non-finite anchors; reject non-positive prices on log scale.
- [Trade-off] Users cannot reverse direction or customize turns. → Fix clockwise and four turns for this first version; revisit via a separate style-settings change.

## Migration Plan

Implement and unit-test geometry first, then wire tool registration, renderer, hit-testing, layout validation and chart interactions. Update README and add a minor changeset; run package and full checks, sync main specs, validate and archive before starting another change. The geometry was not run in a scratch project during planning; the apply task will validate the formula with focused tests.
