# Design

## Context

See proposal.md for motivation and spec files for observable behavior. The current Datafeed provides one-minute OHLCV history and snapshots; `onReady` advertises only the base interval. The renderer paints two Canvas layers, keeps a fixed 28px time axis, and handles pointer input for crosshair, price scaling, drawings and panning. The chart stage has an image role, so event controls must remain operable outside that subtree. The root package exports its public types through paired ESM/CJS declaration entry points.

The referenced v32 behavior distinguishes bar-attached marks from time-scale marks and describes bar-open alignment, a ten-mark-per-bar limit and plain-text tooltips. These are behavior references only: [Marks](https://www.tradingview.com/charting-library-docs/v32/ui_elements/Marks/) and [Datafeed additional methods](https://www.tradingview.com/charting-library-docs/v32/connecting_data/datafeed-api/additional-methods/). No vendor source, icon or service is used.

## Goals / Non-Goals

**Goals:** Let opted-in feeds return event metadata for a visible symbol/range; show bar and time-axis markers with text details; keep marking independent of OHLC values and preserve compatibility for feeds that do not opt in.

**Non-Goals:** Mark editing or persistence, external images, HTML tooltip content, static-data marks, event news streams, live mark subscriptions, countdowns or complete corporate-action calendars.

## Decisions

### Optional, interval-aware Datafeed contract

Extend `DatafeedConfiguration` with optional `supportsMarks` and `supportsTimescaleMarks` flags. Add optional Promise-based `getMarks(info, request)` and `getTimescaleMarks(info, request)` methods. `MarkRequest` carries a half-open `[from,to)` UTC millisecond range and the current `Interval`. Export `ChartMark`, `TimescaleMark` and `MarkRequest` from the component and package roots. A missing flag means unsupported, even if a method happens to exist; a true flag with no corresponding method returns an empty layer.

Alternative: accept a top-level `TradingChartProps.marks` array. Rejected because event data belongs with the selected symbol's feed and the active resolution. Requiring methods on every feed was rejected because it would break existing users.

`ChartMark.time` must match a current interval bar's open timestamp; unmatched marks are dropped. Keep a stable response order and cap at ten marks per bar. `TimescaleMark.time` may be any instant inside the requested range. Shapes are geometric only; text is rendered as text, never HTML. Query and render times remain UTC even when the chart display timezone changes.

### Query only settled visible ranges

Expose the single resolved `onReady()` configuration alongside symbol metadata in the `useDatafeed` snapshot; do not call `onReady()` a second time for marks. Add a dedicated hook around that feed metadata and the visible time range. It requests only the mark types advertised by `onReady`, after bars and a visible range exist. Key results by feed, symbol, interval and UTC bounds. Debounce range changes briefly so panning does not issue one request per animation frame. Ignore any result whose generation key is no longer current; on failure, clear that mark layer and leave price data intact.

Alternative: attach marks to history bars or include them in the live subscription. Rejected because marks have a separate lifecycle and must not alter OHLC snapshots. Theme, style, scale and display-timezone changes reuse the current event response; a symbol, interval or visible UTC range change requests a new one.

### DOM marker controls over the Canvas

Render chart marks as absolutely positioned buttons outside the stage's `role="img"` subtree. Position each at its bar's x coordinate just above the high, clamp it within the plot, and stack marks for the same bar. Render timescale marks in a separate row immediately above the time labels; reserve that row only while valid timescale marks exist. This keeps the current 28px axis and plot geometry unchanged when no marks are present. Use the existing scene mapping for positions, without adding markers to the price range or indicator input.

Alternative: draw marker pixels into Canvas and implement custom pointer hit testing. Rejected because the existing canvas has no keyboard focus and each marker would need a separate accessible control layer anyway. The DOM buttons provide pointer, touch and keyboard activation directly. In cursor mode they take hit priority over blank-area panning; an active drawing tool retains its existing gesture priority.

Show the `text`/`tooltip` lines in a plain-text detail popover on hover/focus; click or tap pins it. Escape/outside activation closes it and focus returns to the marker. The popover is an ordinary chart overlay, not a modal dialog, so it does not block chart navigation.

### Package surface and Playground

Re-export the three new types through `src/components/TradingChart/index.ts` and `src/index.ts`; the added methods and flags remain optional. The package test writes temporary `.mts` and `.cts` consumers outside the source typecheck set after the build, then checks each through Node16 package self-resolution. Add a Playground event-feed mode with sample dividend and earnings records. No runtime dependency or manifest change is needed.

Scratch verification ran a Node prototype using four interval bars and 14 candidate marks. It kept ten exact bar-open matches, discarded an unaligned chart mark, kept only the in-range timescale mark, and excluded `to`. It did not validate rendered geometry, focus behavior or touch interactions; apply-phase tests and Playground checks cover those.

## Risks / Trade-offs

- [Feed event time does not match an interval bar] → skip the chart mark instead of moving the candle or falsifying its timestamp; timescale marks remain available for exact event time.
- [Rapid panning creates stale network responses] → debounce, key by range/source and discard stale generations.
- [Many events occupy the same bar or x coordinate] → cap bar marks at ten, stack them, and place timescale marks in collision lanes; omit marks that cannot fit the visible axis.
- [Canvas is exposed as one image] → keep keyboard-operable marker buttons outside the `role="img"` subtree and include event label/time in accessible names.
- [Legacy feeds do not implement event queries] → default both support flags to false and make the methods optional.

## Migration Plan

No migration is required. Existing feeds and static data render as before. Feed authors opt in by setting one or both support flags and implementing the corresponding range method. Ship additive API/type changes as a minor changeset.
