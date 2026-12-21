# Design

## Context

See `proposal.md` for motivation and `specs/components/trading-chart/spec.md` for the behavior contract. `TradingChart` currently loads one symbol through `useDatafeed`; the Canvas render input and visible price range are based on the primary bars. `Datafeed` already provides search, resolution, history, and independent subscription IDs. Layout schema v1 stores chart settings, indicators, and drawings but not secondary symbols. The bundled offline feed currently only searches and resolves DEMO, so it cannot exercise comparison search in the local Playground.

## Goals / Non-Goals

**Goals:**

- Add multiple Datafeed-backed comparison series to the primary time axis without changing the primary symbol.
- Normalize each comparison to its first valid close in the visible time range and make the comparison lines fit the shared percentage axis.
- Retain comparison symbol keys in saved layouts while fetching all bars from the current Datafeed.
- Keep local Compare acceptance independent of external market services by adding deterministic synthetic symbols.

**Non-Goals:**

- Separate panes, separate comparison price axes, or static-data comparisons without a Datafeed.
- Spread, correlation, or backtest calculations.

## Decisions

1. **Reuse the existing Datafeed session lifecycle for many symbols.** Add a multi-symbol hook beside `useDatafeed` that starts one existing session per comparison symbol, returns snapshots keyed by symbol, forwards range/session updates, and disposes every session on list/feed/interval change or unmount. Reimplementing history aggregation and subscription cleanup in the chart was rejected because it would duplicate the single-symbol lifecycle and risk diverging behavior.

2. **Render comparisons as Canvas lines on one percentage axis.** Align bars by UTC time, skip missing comparison values to leave visible gaps, and rebase each series at the first valid close in the visible range. The first comparison switches the price scale to percentage mode; removing the final comparison leaves the current mode in place, and the normal scale controls remain usable. A separate pane or independent scale was rejected because the feature is an overlay comparison.

3. **Extend the current render scene rather than creating a second renderer.** Pass comparison snapshots and theme-derived colors through the existing render input, include normalized comparison prices in automatic range calculation, and draw the lines inside the primary plot clip. A DOM/SVG overlay was rejected because it would need separate coordinate, clipping, and resize logic.

4. **Reuse symbol search and expose series management in the legend.** The Compare button opens the existing symbol-search flow in a comparison mode; selecting a unique result appends it, and a colored legend entry reports its relative change and removes it. A second search implementation was rejected to keep asynchronous search, focus behavior, and error handling consistent.

5. **Persist identifiers, not market data.** Add optional `comparisonSymbols` to layout content. Missing fields in existing layouts parse as an empty list; loading a layout replaces the configured comparison list and resolves it through the current Datafeed. Primary-symbol changes retain configured comparisons and request their new aligned series. Embedding bars or feed objects was rejected because both are source-specific and can become stale.

6. **Use existing theme tokens for comparison colors.** Assign distinct colors from the chart's existing theme palette and cycle only if more series are added than palette entries. Adding public theme options was rejected because this feature does not require new theme API surface.

7. **Extend the existing offline Datafeed with synthetic comparison symbols.** Add deterministic ACME and ALT fixtures while preserving DEMO's current sequence. A new Playground-only fetch path was rejected because it would not test the package's actual `Datafeed` contract.

## Risks / Trade-offs

- [Risk] A comparison symbol may resolve or load unsuccessfully. → Keep the primary chart usable, show an unavailable state for that entry, and allow removal.
- [Risk] Several live comparison feeds can increase memory and redraw work. → Reuse one bounded history session per symbol, discard stale callbacks on cleanup, and render only points intersecting the visible time range.
- [Risk] Synthetic symbols could be mistaken for real market data. → Name them as synthetic examples in the feed metadata and README; keep the feed fully offline.
- [Trade-off] The first visible comparison close is the normalization base, so panning can change the displayed percentage baseline. This is part of the specified comparison behavior and will be tested at different visible ranges.
- [Verification] The official compare-specific page could not be fetched in this environment. The implementation behavior is grounded in the existing Datafeed contract and the public comparison description; automated and local Playground checks remain required by `tasks.md`.

## Migration Plan

No public API, dependency, or persisted-layout version change is required. `comparisonSymbols` is an optional field in schema v1; older layouts load with no comparisons. Add a minor changeset for the user-visible Compare behavior.
