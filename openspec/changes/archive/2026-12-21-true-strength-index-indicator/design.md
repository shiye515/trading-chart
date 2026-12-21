# Design

## Context

See `proposal.md` and the TSI delta. Existing EMA computation uses a full-period SMA seed and restarts on null inputs. The pane renderer supports bounded oscillators, reference guides and multiple line plots.

## Goals / Non-Goals

**Goals:**

- Add TSI with long/short/signal defaults 25/13/7.
- Double-smooth close momentum and absolute close momentum with EMA stages.
- Return neutral zero when the final absolute-momentum denominator is zero.
- Show TSI and signal on a fixed -100..100 pane with zero and ±25 guides.

**Non-Goals:**

- A histogram or additional input periods.
- Changes to EMA or other indicators.
- Alerts, signals or strategies.

## Decisions

1. **Create aligned momentum and absolute-momentum arrays.** For each finite close after a previous finite close, momentum is `current - previous`, and the denominator input is its absolute value. When close is invalid, clear the previous-close reference; the next valid close only re-establishes the reference and emits no momentum, so no artificial gap change is introduced.

2. **Double-smooth both arrays in the same order.** Apply long EMA then short EMA to momentum and absolute momentum. Use the same lengths and null alignment for both paths. The maximum absolute value of their ratio stays in the theoretical [-100,100] range; return null for non-finite intermediates, and 0 when the denominator is zero.

3. **Smooth signal only from valid TSI.** Calculate EMA(signal) over the aligned TSI values; null values restart its seed. The signal line appears only after the full signal period of valid TSI observations.

4. **Use a fixed oscillator scale with guides.** Render both lines on a fixed -100..100 axis with -25, 0 and +25 guides. Unlike price-normalized indicators, the TSI range has a defined interpretation, so a data-scaled axis was rejected.

No scratch consumer project was run. Formula, neutral flat input, staged warm-up, invalid recovery, pane guides, Playground and package tests verify behavior.

## Risks / Trade-offs

- [Risk] The cascaded EMA stages delay the first output. → State and test the staged warm-up explicitly.
- [Risk] A flat momentum series has a zero denominator. → Define its neutral TSI as zero.
- [Trade-off] A fixed scale can leave unused vertical space. → Preserve the indicator's -100..100 interpretation and threshold guides.

## Migration Plan

Register TSI and tests, route its pane through the bounded oscillator renderer, update README and minor changeset, then validate Playground and full package. Existing layouts need no migration.
