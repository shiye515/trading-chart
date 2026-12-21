# Design

## Context

See `proposal.md` and the component delta. Built-in indicators return one point per source bar, and the separate-pane renderer already draws histogram plots against a zero baseline. The main chart's existing volume overlay is rendered independently and must remain unchanged.

## Goals / Non-Goals

**Goals:**

- Add a zero-input, separate-pane Volume indicator using each source bar's raw volume.
- Color the full bar volume by source OHLC direction: `close >= open` is up, otherwise down.
- Keep all existing indicators and the price-pane volume overlay unchanged.

**Non-Goals:**

- Volume averages, cumulative volume, volume profile, or a volume oscillator.
- User settings for colors, row size or source fields.
- New dependencies, API props or package exports.

## Decisions

1. **Represent direction as two histogram plots.** Each point contains either `upVolume` or `downVolume`, with the other null. The existing plot model has one color per plot, so this preserves directional coloring without changing shared indicator APIs. Adding per-point colors to `IndicatorPoint` was rejected as an unnecessary cross-cutting API change.

2. **Use one built-in definition with no inputs.** Height is the finite, non-negative source bar volume; no smoothing or scaling is applied. Zero volume remains a visible zero-height datum. Bars with invalid volume produce nulls. A moving average was rejected because the request is for the standard volume study.

3. **Use the existing separate-pane histogram renderer and automatic zero-based scale.** This keeps Volume aligned to the common time axis and gives it its own numeric axis. Modifying the main pane overlay was rejected because that overlay is already part of the chart base behavior.

No isolated scratch consumer project was run during planning. Implementation will verify the calculation with unit tests and the pane with renderer/root/Playground checks, followed by the full package gate.

## Risks / Trade-offs

- [Risk] Close direction can differ from a previous-close comparison on gap bars. → Define direction explicitly as `close >= open`, matching source candle body direction.
- [Risk] Invalid negative or non-finite volume can distort the pane scale. → Return null for such values; keep finite non-negative volume unmodified.
- [Trade-off] Two plots appear as two legend outputs. → Use concise Up/Down labels and the definition short name Volume; a richer plot-group model is outside this change.

## Migration Plan

Register Volume among built-ins, test its calculations and pane output, document it, and add a minor changeset. Existing layouts need no migration; existing configs and the main pane volume overlay remain compatible.
