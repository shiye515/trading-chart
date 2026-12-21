# Design

## Context

See the proposal and component spec delta. Registered indicators are calculated one point per bar and rendered through the shared overlay renderer. A visible-range profile is instead an aggregate over the current horizontal viewport, and its output consists of price bins rather than time-series points. Raw source bars can have different timestamps/values from transformed display bars.

## Goals / Non-Goals

**Goals:**

- Reuse built-in indicator registration, picker, input dialog, Quick Search and layout input persistence.
- Recompute profile bins from raw primary OHLCV bars mapped to the visible display-time range.
- Draw profile rows, up/down volume, POC and value-area limits without modifying chart data or scales.

**Non-Goals:**

- Trade-level or lower-timeframe volume accuracy, a separate profile pane or user-configurable width/colors.
- Per-bar scalar output in the indicator legend; the profile is a viewport aggregate.

## Decisions

1. **Register a specialized overlay definition.** Use definition id `volumeProfileVisibleRange`, inputs `rows` (default 24, 8–100) and `valueAreaPercent` (default 70, 1–100), and a null placeholder plot to satisfy the current indicator-definition contract. Keep its indicator legend control row so users can edit/remove the study, but omit the empty per-bar value field. Creating a separate chart API toggle was rejected because built-in studies already own the indicator picker/settings/layout workflow.

2. **Pass raw source bars to the renderer.** Derive the visible time interval from the display bars at the current viewport's first/last positions, then filter the raw primary OHLCV bars by that interval. This preserves raw volume and works when displayed candles use Heikin Ashi or other transformations. Replay supplies only its currently available primary history.

3. **Use uniform per-row volume allocation.** Determine min low/max high from valid visible bars, divide the range into equal price rows and share each bar's volume equally across all rows intersecting its high/low range. A flat bar contributes to the single row containing its price; invalid bars and non-positive/non-finite volume are skipped. Proportional overlap weighting was rejected because the first release advertises an OHLCV estimate, not inferred intrabar trades.

4. **Compute value area deterministically.** Choose the maximum-total-volume row as POC, breaking ties toward the lower-priced row. Starting at POC, repeatedly add the adjacent row with greater volume until cumulative volume reaches the configured percentage; equal adjacent volumes choose the lower-priced row. Up/down portions use the existing theme volume colors. Render a right-anchored profile within a fixed 30% of plot width, highlight POC/value-area boundaries and clip all geometry to the plot.

5. **Keep profile output out of price autoscale.** Profile bins are a distribution of current visible prices, not new price observations. The existing primary bars and price series remain the sole source of scale bounds. Recompute profile on any viewport, input, source or visible-data update.

## Risks / Trade-offs

- [Risk] Uniform bar-range allocation can differ from true traded volume at price. → State clearly in the UI docs that it estimates distribution from OHLCV and does not fetch lower-timeframe/trade data.
- [Risk] A transformed style's display-time range can include a partial source bucket. → Filter raw bars by the inclusive visible display endpoint times, following the chart's existing source-time mapping.
- [Trade-off] A fixed profile width may cover price bars. → Keep it translucent, right-anchored and clipped; do not reserve plot space or change the viewport.

## Migration Plan

Add the built-in definition and calculation placeholder, wire its inputs into the existing study UI and persistence, pass source bars to the overlay renderer, implement bin/POC/value-area drawing and hide its empty legend values. Test allocation math, ties, invalid data, input changes, viewport updates and price-scale invariance; document the OHLCV estimate, add a minor changeset and run `pnpm check` plus strict OpenSpec validation. No scratch consumer project has been used.
