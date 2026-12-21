# Design

## Context

See `proposal.md` and the PPO delta. MACD already combines configurable fast/slow EMA values with a signal EMA and histogram; the existing EMA helper seeds from a full SMA and restarts after invalid input. Signed panes include zero and draw its baseline.

## Goals / Non-Goals

**Goals:**

- Add `ppo` with fast/slow/signal defaults 12/26/9.
- Calculate percentage difference of fast and slow close EMAs, a signal EMA and histogram.
- Return null when slow EMA is zero or source data has not warmed up; restart signal warm-up after gaps.
- Render three plots in a separate signed pane with zero baseline.

**Non-Goals:**

- Changes to MACD or EMA calculation.
- Fixed PPO bounds, threshold guides or percent-formatted pane labels.
- Alerts, crossovers or trade strategies.

## Decisions

1. **Reuse existing EMA behavior.** Calculate fast and slow EMA with full-period SMA seeds. If the fast period exceeds slow, order the effective periods as MACD does. This keeps default and custom inputs valid without duplicating EMA logic.

2. **Normalize by slow EMA.** Use `100 × (fast - slow) / slow`. A zero or non-finite slow EMA yields null because the ratio is undefined. Negative non-zero slow EMA values remain valid; the formula is not clamped to a price assumption.

3. **Calculate signal from contiguous valid PPO values.** Feed null on source gaps or zero denominators into EMA(signal); the existing helper resets and restarts its full-period seed after such gaps. Histogram is emitted only when both PPO and signal are finite.

4. **Keep output unbounded except for finiteness.** PPO can exceed common visual thresholds, so do not clamp its value. The signed pane auto-scales the three series around a zero-inclusive range.

5. **Reuse the existing signed oscillator pane.** Add `ppo` to the signed scale/zero baseline routing; no new renderer primitive or dependency is required. Scratch consumer project not run; formula, invalid recovery, renderer, root and Playground checks verify the behavior.

## Risks / Trade-offs

- [Risk] A near-zero slow EMA can produce a very large PPO. → Keep finite values without clamping and use the existing adaptive signed scale.
- [Risk] EMA gaps can produce a premature signal if nulls are skipped. → Preserve aligned nulls so EMA restarts its seed.
- [Trade-off] Axis labels use generic number formatting rather than percent formatting. → Keep renderer scope limited to the existing signed pane contract.

## Migration Plan

Register PPO and its tests, add pane routing and lifecycle coverage, update README/changeset, then validate Playground and the full package. Existing layouts need no migration.
