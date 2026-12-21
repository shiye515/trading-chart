# Design

## Context

See `proposal.md` and the replay delta. The chart currently renders all loaded bars from `bars`, derives indicator results from the full series, and keeps viewport state in the engine ref. The bottom toolbar already hosts timeline and chart controls.

## Goals / Non-Goals

**Goals:**

- Add replay controls without changing the public chart props or datafeed contract.
- Render only the prefix through the replay cursor, including derived indicators and time-aligned comparisons.
- Advance on a one-second timer, support one-bar stepping, and pause at the loaded end.
- Restore the complete series and pre-replay viewport on exit.

**Non-Goals:**

- Fetching unseen data or changing subscriptions during replay.
- Persisting replay state in saved layouts.
- Variable speed, trade execution or replay-specific drawing tools.

## Decisions

1. **Start at the leftmost visible bar.** The replay action captures the current viewport and chooses the first visible integer bar. The user can pan to a historical section before starting; starting at the right edge was rejected because a default chart view often already ends at the latest loaded bar and would provide nothing to play forward.

2. **Keep the full loaded series as the source and derive a visible prefix.** Maintain a zero-based replay cursor into loaded bars. While active, the primary chart series is `bars.slice(0, cursor+1)`; indicators are recalculated on that prefix and comparison series are filtered through the cursor bar time. The underlying datafeed and source array remain intact.

3. **Use ephemeral local component state.** Replay index and playing state are not serialized to layout storage. Capture the viewport before entry and restore it on exit. This preserves the chart session while avoiding persisted partial-history layouts.

4. **Advance at one bar per second.** A component effect owns and clears the timer when paused, exited, at end-of-data, or when source/interval changes. A one-bar step pauses playback; at the final loaded bar automatic playback stops but replay remains active until exit.

5. **Put controls in the bottom toolbar.** Inactive replay shows a start button. Active replay exposes Play/Pause, Step, Exit and an accessible `current/total` position. Speed controls were deferred to avoid expanding the interaction surface before the core flow is tested.

No scratch consumer project was run. Unit/root tests, timer tests, Playground and full package checks verify the behavior.

## Risks / Trade-offs

- [Risk] Starting at the rightmost visible bar is less explicit than clicking a candle. → Preserve pan/zoom before entry and expose the replay position.
- [Risk] Recomputing indicators on each step costs O(series length). → Only one new bar is revealed per step; current synthetic histories are bounded and correctness is prioritized.
- [Trade-off] Replay uses only already-loaded bars. → Clearly stop and pause at the last loaded bar without changing subscriptions.

## Migration Plan

Add transient replay state and toolbar controls, update chart/root tests and README, then verify the Playground and full gate. No saved-layout migration is needed.
