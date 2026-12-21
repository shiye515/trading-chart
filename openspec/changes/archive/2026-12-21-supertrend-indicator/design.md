# Design

## Context

See `proposal.md` and the Supertrend delta. Built-ins can reuse the Wilder ATR calculator, and the overlay renderer maps line plots onto the shared price scale.

## Goals / Non-Goals

**Goals:**

- Add `supertrend` with ATR length 10 and multiplier 3 defaults.
- Calculate basic bands, trailing final bands, trend flips and an active-band overlay.
- Reset trend state on invalid OHLC/ATR gaps and reinitialize once ATR is valid again.

**Non-Goals:**

- Separate trend-direction plot, fills, alerts or strategy signals.
- Alternate ATR methods or source prices.
- Changes to the standalone ATR study.

## Decisions

1. **Reuse Wilder ATR.** Calculate the existing ATR series with the configured period. This ensures Supertrend shares ATR's first high-low range, full-period seed and invalid-data warm-up rather than duplicating it.

2. **Calculate bands from bar midpoint.** Basic upper/lower are `(high+low)/2 ± multiplier × ATR`. Final upper is the basic upper when it is below the prior final upper or prior close was above that upper; otherwise it retains the prior upper. Final lower uses the symmetric condition: accept a higher basic lower or when prior close was below the prior lower; otherwise retain the prior lower.

3. **Initialize direction from close vs midpoint.** At the first valid ATR, initialize up when close ≥ midpoint and output final lower; otherwise initialize down and output final upper. This gives a deterministic first plotted value without requiring an extra price-change bar.

4. **Reverse on close crossing the prior active band.** An uptrend reverses down when close < prior final lower; a downtrend reverses up when close > prior final upper. On reversal, output the newly active opposite band, using the current basic band constrained by its corresponding trailing rule. High/low wicks alone do not reverse the trend; a close crossing was chosen for stability and ease of specification.

5. **Reset at invalid inputs and guard arithmetic.** Invalid OHLC or unavailable ATR clears prior bands/trend. Non-finite bands also clear the state and emit null. After ATR warms up, trend initializes anew.

6. **Use a single active-band line.** The overlay emits `supertrend` only for the current trend direction; it remains null on the inactive side to produce visual gaps at reversals. A two-line upper/lower output was rejected because the common Supertrend view emphasizes only the active trailing band.

No scratch consumer project was run. Math, renderer/root, Playground and package checks provide verification.

## Risks / Trade-offs

- [Risk] Implementations vary in seed and reversal boundaries. → Define initialization and strict close-crossing rules and test them explicitly.
- [Risk] ATR gaps can leave stale bands. → Reset all trend state whenever ATR is null.
- [Trade-off] Only the active band is drawn, so direction is conveyed by line placement rather than separate colors. → Keep a single continuous-looking overlay consistent with existing line plots.

## Migration Plan

Register Supertrend and its inputs, test formula/reversal/gaps and overlay lifecycle, update README/changeset, validate Playground and full gate. Existing saved layouts need no migration.
