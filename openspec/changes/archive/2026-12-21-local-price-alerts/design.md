# Design

## Context

See the proposal and component spec delta. The chart-body context menu already anchors at the pointer's client coordinates; the current drawing scene provides its inverse price mapping. Primary bars are available in `bars`, and datafeed updates replace or append the latest bar. There is no alert model, alert manager or persistence contract.

## Goals / Non-Goals

**Goals:**

- Capture a raw price from the context-menu pointer and create multiple chart-local alerts.
- Evaluate directional close crossings only against price updates that occur after alert creation.
- Display active threshold lines and triggered/active state in an accessible manager.
- Clear alerts when the chart changes its symbol or data source.

**Non-Goals:**

- Server/localStorage persistence, cross-panel synchronization, browser/OS notifications or public callbacks.
- High/low touch triggers, indicator conditions, repeated trigger scheduling or alerts during Bar Replay.

## Decisions

1. **Use a small chart-local alert record.** Store a unique id, raw threshold, direction (`up`, `down`, `either`), latest reference close and active/triggered status. Keep it in component state rather than drawings or saved layout data; drawings represent user geometry and layout serialization intentionally excludes transient alert state.

2. **Create from the context-menu price.** On selection, map the stored pointer y coordinate through the current scene's inverse price scale and open an alert form with that price. Non-plot locations and Replay are unavailable. A separate toolbar-only flow was rejected because the pointer already identifies the intended threshold naturally.

3. **Detect close crossings on subsequent updates.** Seed each alert's reference close with the latest primary close at creation. For every later primary bar snapshot, compare previous close and new close according to direction, then mark matching alerts triggered once. This avoids firing from old loaded history and supports revisions to the current feed bar.

4. **Render and manage alerts without changing chart mechanics.** Draw active thresholds as clipped horizontal guides on the plot. Add a manager dialog reachable from the plot context menu, showing threshold/direction/status and remove actions. Trigger status uses a chart-local `aria-live` message. Alert lines do not participate in drawings, undo history, snapping or hit testing.

5. **Scope state to source and symbol.** Clear alerts on symbol or source changes; do not synchronize them across grid panels or persist them in layouts. This keeps the first milestone deterministic and avoids silently restoring stale thresholds against another instrument.

6. **Suspend evaluation during Replay.** Disable alert creation while Replay is active or selecting a start. Existing alerts remain listed but do not observe replay cursor truncation; on Replay exit, reseed their reference close from the full-data latest bar before monitoring resumes.

## Risks / Trade-offs

- [Risk] Rapid successive bar snapshots can produce duplicate triggers. → Transition each alert from active to triggered atomically and ignore later crossings for that alert.
- [Risk] A price-mode change could make a threshold appear to move. → Store raw price and convert through the active scale for drawing.
- [Trade-off] Alerts do not survive unmount or layout reload. → Keep this explicitly chart-local until a storage/callback contract is designed separately.

## Migration Plan

Implement pure crossing helpers and tests, add alert records/context-menu creation/manager tests, render active levels and test feed crossings/source cleanup, document the local-only behavior and add a minor changeset, then run `pnpm check` and strict OpenSpec validation. No scratch project has been used.
