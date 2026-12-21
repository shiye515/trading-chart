# Design

## Context

See proposal and symbol-sync delta. `TradingChart` already keeps a local symbol selection and `SymbolSearchDialog` returns a resolved search result; the grid registers controllers for every child panel.

## Goals / Non-Goals

**Goals:**

- Broadcast only symbols selected from a visible chart's search results.
- Apply requests to visible sibling charts that can resolve symbols through their own datafeeds.
- Prevent rebroadcast and preserve each chart's non-symbol configuration.

**Non-Goals:**

- Syncing intervals, chart styles, scales, drawings or external prop updates.
- Replacing static data or relabeling built-in demo series.

## Decisions

1. **Use a one-way panel controller.** The source publishes the selected symbol; the grid routes it to visible siblings; receivers call a local symbol setter that never publishes. This builds on the existing panel registry rather than forcing consumers to control every child.

2. **Check receiver eligibility locally.** Each chart reports whether it has an active datafeed and is not showing static `data`. The source search is already available only in that state; receivers without that capability ignore the request.

3. **Resolve symbols independently.** Send only the result's symbol string. Each receiver asks its own datafeed to resolve it, keeping feed-specific metadata, subscriptions and failure handling local. No interval, style, indicators or scale state are copied.

4. **Keep the feature opt-in.** `syncSymbol` defaults to false independently of the other grid sync options. External `symbol` prop changes and layout restore do not initiate broadcasts.

## Risks / Trade-offs

- [Risk] A receiver's datafeed may not support the selected symbol. → Let that chart use its existing resolution-error behavior; source and other receivers continue independently.
- [Trade-off] Receivers may display different descriptions for the same symbol. → Use each feed's own resolved metadata rather than copying source labels.

## Migration Plan

Extend the private panel context and controller with symbol publish/apply and feed eligibility, add the opt-in grid prop, test menu and receiver behavior, then verify in the Playground. Document `syncSymbol`, add a minor changeset and run the full package gate. No dependencies or saved-state schema changes. Playground behavior has not yet been verified; the acceptance task will exercise the existing local app.
