# Design

## Context

See proposal.md for motivation and spec.md for the observable contract. The datafeed already exposes `SymbolInfo.timezone` and `session`, but the bottom bar is disabled, `ticks.ts` and `renderer.ts` format UTC fields, and `useDatafeed` discards base-minute history after aggregating it. Existing aggregation is explicitly UTC based. `GoToDialog` also has an established UTC input contract.

## Goals / Non-Goals

**Goals:** Let each chart display times in an IANA zone, choose Regular or Extended visibility when a valid feed session exists, and keep bars, indicators and live updates consistent with that selection.

**Non-Goals:** Change UTC timestamps or aggregation bucket boundaries; reinterpret Go To input; add public controlled props, holidays, exchange calendars, generated extended bars, marks or persisted settings.

## Decisions

### Display timezone and formatting

Store a per-chart timezone selection as either `exchange`, `UTC` or a canonical IANA identifier. Default feed charts to Exchange and static/synthetic charts to UTC. `exchange` follows the currently resolved symbol; an explicit IANA zone and UTC remain selected when the symbol changes. Use the native `Intl.DateTimeFormat`/`Intl.supportedValuesOf('timeZone')` platform APIs to populate and search the timezone dialog, with UTC plus the current exchange zone as fallback if zone enumeration is unavailable.

Alternative: add a timezone package or ship a fixed region list. Native Intl avoids another runtime dependency, includes the browser's current IANA data and handles offset changes. User-visible labels include a short offset/zone name at DST overlaps. Go To stays UTC.

Pass the active display zone into `timeTicks` and `formatTimeLabel`. UTC bar timestamps, index positions and time span stay unchanged; calendar fields and labels use the selected zone. Preserve the current nice tick cadence, while detecting local day/month/year changes from formatted zone parts.

Scratch verification in Node: `America/New_York` converted winter `14:30Z` and summer `13:30Z` to `09:30`; the two `2026-11-01 01:30` instants formatted as GMT-4 and GMT-5. `Intl.supportedValuesOf('timeZone')` exists in the local runtime and contains New York. The browser runtime still needs an integration walk-through.

### Session parsing and minute filtering

Accept `24x7` or semicolon-separated `HHmm-HHmm[:days]` segments. Day codes are 1=Sunday through 7=Saturday, an omitted day mask means all seven days, intervals are start-inclusive/end-exclusive, and an end before start crosses midnight. Invalid schedules fail open: show All hours and do not hide bars. No holiday calendar is inferred.

Regular mode checks each UTC minute against session wall time using `SymbolInfo.timezone`; Extended includes all minutes returned by the feed. Display timezone never changes the exchange calendar used for filtering. Apply the mode to base-minute history before calling the existing UTC `aggregateMinutes`, so partial regular-session buckets contain only eligible minutes and existing bucket starts remain intact.

Alternative: hide whole already-aggregated candles by their open time. Rejected because an hourly bucket may straddle the regular-session boundary; that would retain pre/post-market prices and volume in a supposedly regular bar.

Keep base-minute history in the feed state so switching modes can recompute summaries without refetching or resubscribing. History pagination measures the default visible target using eligible aggregated bars and continues until it fills the target or reaches `noData`. Live snapshots update the base cache; a filtered-out minute does not move the Regular view, while Extended shows every supplied snapshot. Indicators recalculate from the newly filtered, aggregated bars.

### Controls and state

Timezone opens a searchable dialog because the complete IANA list is too large for a compact menu. Session opens a shared single-choice menu. Both values are local to the mounted chart. Timezone change only reformats labels; session change recomputes data locally, preserves the UTC viewport when possible and does not touch feed subscriptions. Static data, missing session metadata and `24x7` disable Session filtering and show All hours.

Alternative: extend `TradingChartProps` with controlled/default timezone and session fields. Rejected for this first UI phase: existing bottom controls are internal instance state and the proposal does not require application-level control. This avoids a public API change while retaining symbol metadata as the source for Exchange and session behavior.

## Risks / Trade-offs

- Invalid IANA identifiers or session strings → validate before formatting/filtering and fall back to UTC/All hours without dropping feed data.
- DST gaps/overlaps → let Intl resolve formatting; local session matching uses wall-clock parts and day masks, while raw ordering remains UTC. Tests cover spring-forward, fall-back and overnight sessions.
- Session filtering reduces available bars → page further back to satisfy the 650 eligible-bar target, stopping at the feed's `noData` boundary.
- Large timezone lists cost dialog rendering → filter the IANA identifier list by search before rendering items.
- Holiday closures and early closes are absent from the metadata grammar → show the feed's supplied bars according to weekly session rules; do not invent holiday data.

## Migration Plan

Existing charts with no timezone/session metadata continue to show UTC and All hours. Feed charts begin in Exchange/Regular when metadata parses, otherwise UTC/All hours. No migration or public type change is required. The package's user-visible behavior ships as a minor changeset.
