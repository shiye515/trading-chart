# Design

## Context

See proposal.md for motivation and the delta spec for behavior. The Quick search toolbar button is currently disabled. `SymbolSearchDialog` already searches Datafeed symbols, while drawing tools, chart settings, indicators, Go to date, Object tree, Snapshot, layout management and other actions have separate existing handlers. The v29 release notes describe Quick Search as searching drawings, UI settings and functions; current shortcut documentation specifies Ctrl+K / ⌘+K. These are behavioral references, not code sources: [Quick Search release notes](https://www.tradingview.com/charting-library-docs/v29/releases/release-notes/) and [keyboard shortcuts](https://www.tradingview.com/charting-library-docs/latest/configuration/Shortcuts.md).

## Goals / Non-Goals

**Goals:** Provide a local command catalog that can invoke only actions already implemented by this chart instance. Use the existing modal and toolbar patterns, keep Quick search independent of Datafeed/storage capabilities, and allow keyboard access when the chart is focused.

**Non-Goals:** Search symbols or market data inside Quick search, execute disabled/unimplemented tools, persist queries, add a caller-defined command registry, or listen globally when focus is outside the chart.

## Decisions

### Use an internal typed command catalog

Represent each result with a stable id, category, label, aliases, availability predicate and action id. Build the catalog from existing chart capabilities, then filter it by current state (for example, omit Save layout without storage and omit Remove drawings when there are no drawings). Keep actions local and typed; do not call Datafeed search methods. The separate Symbol search remains the path to market symbols.

Alternative: reuse SymbolSearchDialog for all search. Rejected because it only returns Datafeed symbols and cannot search chart commands. A public command-registration API is deferred so the first catalog can remain consistent with actions the component actually supports.

### Group results and dispatch through existing handlers

QuickSearchDialog owns the query and selected result index. It filters the internal catalog by case-insensitive substring matching over labels and aliases and renders results under Drawings, UI settings and Functions. Selection closes Quick Search before routing to the existing action handler. Drawing entries set the current drawing tool without creating an object; dialog entries replace Quick Search with the destination dialog. Settings entries target the corresponding SettingsDialog tab.

Alternative: execute commands directly inside the dialog. Rejected because it would keep a modal open while opening another dialog and bypass existing chart state transitions.

### Scope the shortcut to the focused chart

Handle Ctrl+K / Meta+K at the chart root, prevent the browser default only when the chart has focus, and ignore events from inputs, textareas and contenteditable elements. The global window listener alternative is rejected because multiple chart instances could compete and a page-level handler can intercept unrelated browser shortcuts.

### Reuse the existing Dialog focus model

Add `quickSearch` to the existing dialog state and render QuickSearchDialog with Dialog. The chart stores the element that opened the palette (toolbar button or the shortcut event target) as the return-focus target. Existing Dialog behavior continues to handle Escape, focus trapping and returning focus.

### Keep settings navigation internal

Quick Search results for Symbol, Status line, Scales and Appearance use the existing SettingsDialog. Add an internal tab selection prop/state so a selected settings result opens the matching tab; this does not change `TradingChartProps` or the published API.

## Risks / Trade-offs

- [Catalog drifts from implemented behavior] → define entries next to the existing action mapping and filter state-dependent commands before rendering.
- [Shortcut steals text entry or browser navigation] → scope it to the chart root, ignore editable targets and call `preventDefault()` only when opening the palette.
- [A selected command opens another modal] → replace the active dialog in one state transition and test focus return/action routing.
- [Quick Search and Symbol Search could appear duplicative] → keep symbol results exclusively in Symbol search; Quick Search may include an action that opens that dialog, but never runs `searchSymbols` itself.

## Migration Plan

No migration, public API or manifest change. Add a minor changeset for the enabled UI behavior. Verify keyboard handling and action dispatch with unit tests; use Playground manual checks for chart-focused Ctrl+K / ⌘+K and representative results. No Quick Search implementation behavior has been prototyped in a scratch project during planning; acceptance tests will validate it during apply.
