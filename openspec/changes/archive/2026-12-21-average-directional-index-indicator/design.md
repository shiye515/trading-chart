# Design

## Context

See `proposal.md` and the ADX delta. The chart already provides a fixed 0–100 pane for bounded oscillators and separate line plots with horizontal reference guides.

## Goals / Non-Goals

**Goals:**

- Add `averageDirectionalIndex` with a single period input defaulting to 14.
- Emit +DI, −DI and ADX after their respective Wilder warm-ups.
- Reset all directional state when required OHLC is malformed.
- Render the three lines on a fixed 0–100 pane with a 25 guide.

**Non-Goals:**

- ADXR or another DX smoothing input.
- Changes to ATR, Parabolic SAR or other Wilder-based indicators.
- User-configurable guides or a public API change.

## Decisions

1. **Count the first bar as the first true-range seed.** At the start of each valid run, TR is high-low and +DM/−DM are zero because no prior bar exists. Seed the three Wilder sums over `period` consecutive bars. Alternative: seed DM only from period-1 transitions; using the same bar count as TR makes warm-up deterministic and explicit.

2. **Use strict dominance for directional movement.** `upMove = current.high - previous.high`; `downMove = previous.low - current.low`. A positive upMove wins only when greater than downMove; a positive downMove wins only when greater than upMove. Ties and nonpositive movements contribute zero to both.

3. **Use Wilder recurrence on smoothed sums.** After the initial period sum, update each smoothed sum as `previous - previous/period + current`. Compute DI from smoothed DM/TR. If smoothed TR is zero, both DI values are zero. DX is zero when DI+ + DI− is zero. ADX seeds from an arithmetic mean of `period` DX values, then uses the Wilder recurrence.

4. **Reset on invalid OHLC or non-finite arithmetic.** Clear previous bar, seeds and all smoothing states. The next valid bar begins a new run with TR high-low and zero DM. This avoids joining unrelated trend segments across malformed data.

5. **Use a fixed 0–100 pane with a 25 threshold.** All three outputs are bounded to 0–100; the 25 line provides a consistent trend-strength guide. A data-scaled pane was rejected because the guide would move with the current data range.

No scratch consumer project was run. Formula, tie, flat movement, reset, renderer, root and Playground tests will verify the behavior.

## Risks / Trade-offs

- [Risk] Seed conventions can shift ADX by one bar. → Specify first-bar TR/zero-DM seeding and test exact warm-up indices.
- [Risk] Tied high/low movements can be double-counted. → Strictly greater comparison assigns zero to both on ties.
- [Trade-off] Fixed bounds may leave unused space. → Keep the interpretable 0–100 scale and stable 25 guide.

## Migration Plan

Register ADX and tests, add fixed-pane routing, update README and minor changeset, verify Playground and full package. Existing layouts need no migration.
