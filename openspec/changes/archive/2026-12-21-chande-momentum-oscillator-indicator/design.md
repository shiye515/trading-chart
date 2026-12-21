# Design

## Context

See `proposal.md` and the CMO delta. The indicator library preserves time-aligned null outputs and the pane renderer supports fixed symmetric signed ranges with reference lines.

## Goals / Non-Goals

**Goals:**

- Add CMO with period 14 and no signal smoothing.
- Calculate a rolling ratio of the difference and sum of positive/negative close changes.
- Return a neutral 0 for a complete flat window, null for incomplete/invalid windows, and recover when enough new changes accrue.
- Display on a fixed -100..100 pane with 0 and ±50 guides.

**Non-Goals:**

- RSI modifications or alternative smoothing methods.
- Signal lines, histograms or custom thresholds.
- Alerts or strategy outputs.

## Decisions

1. **Use close changes over `period` transitions.** The first bar provides a reference close but no momentum change, so the first CMO value is emitted at input index `period`, after `period` valid changes. This avoids treating the first close as a zero-movement observation.

2. **Compute rolling gain/loss sums independently.** For each change, gain is `max(change, 0)` and loss is `max(-change, 0)`. A complete window yields `100 × (gainSum-lossSum)/(gainSum+lossSum)`. If both sums are zero, output 0. Do not clamp valid results; the formula naturally lies in [-100,100].

3. **Reset the close reference at invalid inputs.** Non-finite closes clear the prior-close state. The next valid close establishes a new reference without emitting a change. A non-finite computed close change also produces a gap and rebases the next transition. Rolling windows containing a null change stay null and resume after `period` contiguous valid changes.

4. **Use a fixed symmetric pane.** Fix the axis at -100..100 and draw zero and ±50 guides. Data-scaled axes were rejected because the common reference thresholds must not move as values change.

No scratch consumer project was run. Formula, endpoints, flat movement, invalid recovery, overflow, renderer, root, Playground and package tests will verify behavior.

## Risks / Trade-offs

- [Risk] Including the first close as a zero change shifts first output by one bar. → Treat it only as a reference; require `period` actual changes.
- [Risk] Invalid closes can bridge a large artificial price gap. → Clear the reference and restart the lookback after the next valid close.
- [Trade-off] Fixed scale can leave unused pane space. → Preserve consistent threshold positions and symmetric interpretation.

## Migration Plan

Register CMO, add formula and pane tests, update README and minor changeset, verify Playground and full package. Existing layouts need no migration.
