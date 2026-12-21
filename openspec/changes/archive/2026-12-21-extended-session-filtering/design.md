# Design

## Context

See proposal and the modified `Regular 与 Extended 时段` requirement. `useDatafeed` already retains raw source minutes and rebuilds aggregate bars when the session mode changes; `SymbolInfo.extendedSession` is already part of the public type.

## Goals / Non-Goals

**Goals:**

- Keep Regular filtering based on `SymbolInfo.session`.
- Filter Extended source minutes by a valid non-24x7 `extendedSession` using exchange timezone.
- Preserve all returned minutes when Extended metadata is absent, invalid or `24x7`.
- Reuse retained source minutes for local reaggregation without new network operations.

**Non-Goals:**

- Synthesizing bars or changing raw feed storage.
- Guessing extended hours from the regular session.
- Changing the regular-session default or session menu availability.

## Decisions

1. **Parse the two schedules separately.** Keep the existing regular schedule and parse optional `extendedSession` once from resolved symbol info. Select the schedule in the minute inclusion predicate by `sessionMode`.

2. **Treat non-segment extended schedules as all-feed fallback.** Missing, invalid and `24x7` schedules do not filter; valid segmented schedules use the existing exchange-local minute predicate. This preserves compatibility with feeds that do not advertise extended hours.

3. **Keep raw source minutes unchanged.** Both history and live updates already enter `sourceMinutes`; filtering happens only while rebuilding closed and latest buckets. Mode switches continue to use the existing local rebuild path.

4. **Use `SymbolInfo.timezone`.** The parser/predicate already maps source timestamps into exchange-local weekday and minute; display timezone remains a label-only setting.

## Risks / Trade-offs

- [Risk] A malformed extended schedule could hide bars if treated as empty. → Fall back to all returned minutes and test missing/invalid values.
- [Risk] The regular and extended windows may cross midnight or DST. → Reuse the existing session parser/predicate and add exchange-time tests.
- [Trade-off] Feed data outside `extendedSession` is retained internally but excluded from displayed aggregates. → Preserve raw minutes so mode toggles remain local and reversible.

## Migration Plan

Update the inclusion predicate and session tests, document the metadata semantics, run Playground QA and `pnpm check`. No public types or stored layouts change.
