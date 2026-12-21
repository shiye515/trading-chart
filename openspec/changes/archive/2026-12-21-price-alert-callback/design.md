# Design

## Context

See the proposal and component/package deltas. Local alerts transition to `triggered` in the existing alert update effect, which already has the alert id/direction/threshold and the raw latest primary `Bar` in scope. The package currently exports event types such as `BarClickEvent` through the component barrel and root entry.

## Goals / Non-Goals

**Goals:**

- Deliver a typed event for every newly triggered local alert, once per alert transition.
- Include the raw primary bar without replacing the chart's existing in-chart announcement.
- Export the event type through ESM and CommonJS declarations.

**Non-Goals:**

- A host acknowledgement/reset protocol, retry queue or delivery to any external service.
- Calling the callback for alert creation, historical baseline seeding or Replay cursor movement.

## Decisions

1. **Add an optional `onPriceAlert` prop.** Define `PriceAlertEvent` with alert id, current symbol, raw threshold, direction, UTC trigger time and raw primary bar. This follows the existing callback API pattern; a callback name embedded in alert storage or a generic event bus was rejected because the host only needs a direct notification.

2. **Emit from the one-shot active-to-triggered transition.** When the alert evaluator returns newly triggered alerts, invoke the callback once for each using the exact bar snapshot that crossed. Update the internal alert record/ref before calling out so a rerender cannot re-emit the same alert. Keep the local status announcement and triggered manager row.

3. **Leave event suppression with current alert rules.** The callback follows the existing local trigger evaluator: it is not called for historical baselines, unchanged closes, already-triggered alerts or Replay cursor changes. No second comparison algorithm is introduced for the public event.

4. **Export only the event payload type.** `PriceAlertDirection` remains an internal UI/model union; `PriceAlertEvent.direction` uses the equivalent string-literal union so consumers need one stable named event type. The alternative of exporting alert storage types was rejected because alert records remain private and transient.

## Risks / Trade-offs

- [Risk] A consumer callback may throw during notification. → Keep internal alert state marked triggered before invoking it so the crossing remains one-shot; do not roll back chart state.
- [Risk] Several alerts can cross on one bar update. → Invoke once for each event in the returned triggered list, in alert creation order.
- [Trade-off] Callback delivery is synchronous in the chart update lifecycle. → Document the event contents and let the host enqueue any asynchronous work.

## Migration Plan

Add the event interface/prop and emit it on new trigger transitions; test payload/one-shot/multiple alerts/Replay suppression, then export and typecheck ESM/CommonJS, update README and a minor changeset, and run `pnpm check` plus strict OpenSpec validation. No scratch consumer project has been run; package declaration tests will verify the built exports map.
