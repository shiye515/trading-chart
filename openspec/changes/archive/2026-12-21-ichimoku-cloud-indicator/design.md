# Design

## Context

See the proposal and component spec delta. Built-in studies are definitions in `indicators/builtins.ts`, normalized through the common registry and rendered as aligned line/histogram plots. Indicator results require one point per source bar, so forward/backward Ichimoku placement must be expressed in rendering rather than synthetic data timestamps. The current overlay renderer has no fill-between-two-series primitive.

## Goals / Non-Goals

**Goals:**

- Add a normal registered overlay indicator with validated configurable inputs and layout persistence through existing indicator config behavior.
- Render shifted lines and cloud fill at bar-index positions while preserving raw source bars, scales and viewport.
- Keep the five output values available to the existing indicator legend at each source bar.

**Non-Goals:**

- New public types or a new rendering/plugin framework.
- Extending the time axis or synthesizing bars for forward Senkou projections.

## Decisions

1. **Represent all five values on source-bar points.** Calculate Tenkan, Kijun, Span A, Span B and the current close as Chikou values at each source index; warm-up produces nulls. The existing one-point-per-source-bar contract remains intact. Creating future timestamps or mutating bars was rejected because it would affect data alignment and indicators.

2. **Special-case Ichimoku placement in the overlay renderer.** Draw Tenkan/Kijun at the source index, Senkou values at `index + displacement` and Chikou at `index - displacement`. Compute the visible source-index interval for each projection, and use the same shifted positions when collecting overlay autoscale values. This keeps projections tied to bar spacing and responsive to zoom/pan without changing the viewport.

3. **Fill the cloud as adjacent quadrilaterals.** For consecutive indexes with finite Span A/B values, draw a clipped four-point band. Use separate translucent bullish and bearish fills based on the two span values at each endpoint; leave gaps where either span is unavailable. A single flat histogram-like plot was rejected because it cannot represent the space between two moving boundaries.

4. **Register one built-in overlay with four period inputs.** Use defaults 9/26/52/26; validate positive integer periods using the standard input bounds. Existing picker, settings, Quick Search and layout handling consume the normal definition/config shape, so no new API or persistence format is needed.

## Risks / Trade-offs

- [Risk] Shifted cloud values may be omitted from auto-scale at visible edges. → Include the source values whose shifted x positions intersect the visible plot when calculating the overlay range.
- [Risk] Invalid bars can interrupt the cloud. → Return null for invalid rolling windows and draw separate segments across valid adjacent spans only.
- [Trade-off] Senkou values beyond the existing right margin are clipped. → Preserve the current viewport and draw only where the existing bar spacing exposes plot area.

## Migration Plan

Implement and unit-test the calculation, then add the special overlay rendering and renderer tests for displacement, cloud direction, warm-up and clipping. Add chart-level picker/settings/layout and Quick Search tests, document the built-in indicator and add a minor changeset, then run `pnpm check` and strict OpenSpec validation. No scratch project has been used.
