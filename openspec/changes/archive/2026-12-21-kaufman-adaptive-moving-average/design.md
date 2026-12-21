# Design

## Context

See `proposal.md` and the KAMA delta. Existing moving averages use aligned close data and overlay the price series; the chart serializes indicator inputs in layouts.

## Goals / Non-Goals

**Goals:**

- Add overlay KAMA with ER/Fast/Slow defaults 10/2/30.
- Seed with a full-period SMA, then adapt using Kaufman's squared smoothing constant.
- Restart after invalid closes and guard every intermediate.
- Keep input windows and output timestamps aligned.

**Non-Goals:**

- Modifying SMA, EMA or HMA.
- Additional source fields or alerts.
- Automatic swapping of invalid fast/slow values.

## Decisions

1. **Use SMA to seed each run.** The first KAMA output is the arithmetic mean of the first `length` contiguous valid closes. Starting from the first close was rejected because it makes the initial state depend strongly on one bar. After seeding at index `length-1`, the next bar's ER uses the current close, the close `length` bars ago, and the sum of the `length` intervening absolute changes.

2. **Use the standard efficiency ratio and squared smoothing constant.** `ER = abs(close-currentMinusLength) / sum(abs(one-bar changes))`, with ER=0 when total volatility is zero. `SC = (ER × (fastSC-slowSC)+slowSC)^2`, where each SC endpoint is `2/(period+1)`. The next KAMA is the prior KAMA plus SC times the difference between close and prior KAMA.

3. **Require Fast Length < Slow Length.** Inputs remain individually editable; invalid ordering yields null outputs instead of silently swapping the user's settings. Equal lengths are also invalid because they erase adaptive contrast.

4. **Restart all state on gaps and unsafe arithmetic.** A non-finite close resets seed accumulation and prior KAMA. A non-finite change, volatility sum, ER, smoothing constant or output likewise resets the current run. Warm-up starts from subsequent valid closes.

5. **Zero volatility produces ER zero.** This uses the slowest smoothing endpoint and keeps a constant price series at its unchanged value. Returning null would leave an otherwise valid flat market blank.

No scratch consumer project was run. Tests cover exact seeded values, trend/sideways response, invalid order, flat windows, gaps and arithmetic recovery.

## Risks / Trade-offs

- [Risk] SMA seeding delays the first output by Length-1 bars. → Specify and test the seed alignment.
- [Risk] Fast ≥ Slow makes the smoothing endpoints inverted or equal. → Emit null until the user sets valid ordering.
- [Trade-off] Non-finite arithmetic restarts the seed rather than merely leaving one isolated gap. → Avoid poisoned recursive state and document recovery.

## Migration Plan

Add KAMA and tests, update catalog/docs and minor changeset, verify Playground and full package. Existing layouts need no migration.
