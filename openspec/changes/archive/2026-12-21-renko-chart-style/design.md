# Design

## Context

See the proposal and the two specification deltas. `ChartStyle` currently selects a display-bar conversion before rendering; the viewport, crosshair and drawing anchors follow the display bars' timestamps, while indicator calculations use source OHLCV and match results by time.

## Goals / Non-Goals

**Goals:**

- Add a deterministic ATR-based Renko conversion and expose it in the style menu and public type.
- Keep the conversion causal, so a brick at a source bar does not depend on future bars.
- Preserve multiple generated bricks, unique timestamps, source-volume totals and raw indicator inputs.

**Non-Goals:**

- Kagi, Point & Figure, Range or Footprint.
- Traditional fixed box size or user-configurable ATR period.
- Mutating or replacing datafeed bars.

## Decisions

1. **Use trailing simple ATR(14) per source bar.** Each bar's box size is the mean of up to 14 valid true ranges ending at that bar. Unlike using the final ATR across all history, this avoids future look-ahead and makes earlier boxes stable as new bars arrive. If no positive range exists, that bar generates no brick. The first valid close seeds the series.

2. **Generate an output bar for every crossed box.** Continuations use one box; a reversal requires two boxes and places the first opposite brick one box beyond the previous close. This expands the display series when a source close crosses multiple thresholds. Limiting output to one source slot was rejected because it would merge multiple Renko boxes into a nonstandard tall brick.

3. **Keep generated bars in source-time order.** Bricks from one source bar are placed at evenly spaced timestamps after the previous source time and ending exactly at the source timestamp. Source intervals without bricks are omitted. This allows the existing index-based viewport to space bricks uniformly while preserving a source time on each completed bar; layout, crosshair and datafeed state remain time-based.

4. **Carry and distribute volume.** Source volume accumulates across intervals with no brick and is divided across the next group of bricks, with a remainder on the last brick. The sum is preserved without assigning one source volume multiple times.

5. **Keep indicators on raw data.** The existing indicator pipeline remains untouched. Since each source interval's last brick has the exact source timestamp, source indicator points align with that final brick; intermediate bricks have no source indicator point.

6. **Reuse the existing style and declaration paths.** Add the style to `CHART_STYLES`, map it to a built-in SVG glyph, and draw its bricks as wickless bodies. `layoutState` already validates styles against `CHART_STYLES`, so saved `renko` styles remain serializable without a schema migration. No package manifest or dependency changes.

## Risks / Trade-offs

- [Risk] Synthetic fractional timestamps can format to the same wall-clock label for several bricks in one source interval. → Keep the timestamp monotonic and reserve the exact source time for the last brick; chart spacing remains by brick index.
- [Risk] Very large price gaps can produce many boxes. → Reject non-finite or unsafe box counts before allocation; finite movements retain one brick per crossed box. No arbitrary cap is introduced.
- [Trade-off] Simple ATR(14) is one deterministic default, not every Renko sizing mode in the reference chart. → Keep additional sizing modes as separate follow-up work.

## Migration Plan

Add the transform and unit tests, integrate the renderer/menu/icon and component tests, extend ESM/CJS type tests, update README and a minor changeset, verify the existing Playground, then run `pnpm check` and strict OpenSpec/spec validation. The implementation and demo behavior have not yet been verified.
