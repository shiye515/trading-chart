# Design

## Context

See proposal and the two specification deltas. `TradingChart` currently tracks a local selection alongside the `symbol` prop; the grid's symbol-sync controller and chart-layout restore both have internal symbol setters.

## Goals / Non-Goals

**Goals:**

- Offer a controlled symbol mode and a selection callback without changing existing consumers' local behavior.
- Route symbol-search, grid-sync and layout-restore requests through the same controlled/uncontrolled policy.
- Keep the exported callback type available through both package entry points.

**Non-Goals:**

- Controlling search text/results or mirroring prop-driven symbol changes to the grid.
- Modifying datafeed resolution or receiver eligibility.

## Decisions

1. **Use the controlled pair `symbol` + `onSymbolChange`.** The chart is controlled only when both are supplied. This differs from treating every `symbol` prop as controlled, which would break current users who pass an initial ticker and then use the built-in search. A callback alone remains an observer while the chart updates locally.

2. **Centralize symbol requests.** Search selection and a received `syncSymbol` request report the requested symbol. In controlled mode they wait for the parent prop; otherwise they update the existing local symbol state. A saved-layout restore for another symbol calls the callback and aborts before applying any state; the consumer can retry after updating the prop. External prop changes remain authoritative and do not call the callback.

3. **Keep grid propagation one-way.** A source search selection can still broadcast the requested symbol. A controlled receiver calls its callback but does not publish again, so there is no sync loop; the receiver's view follows its owner.

4. **No dependency or manifest change.** Extend `TradingChartProps` and package declaration tests; keep existing ESM/CJS export mechanisms.

## Risks / Trade-offs

- [Risk] A controlled parent ignores a request, leaving the displayed symbol unchanged. → This is the expected controlled-component contract; the callback carries the request.
- [Trade-off] `symbol` alone retains the historical local-selection behavior. → Document the two-prop controlled contract clearly.

## Migration Plan

Add `onSymbolChange`, update all three request sources, test controlled/uncontrolled/grid/static/layout-restore cases, update package type tests and Playground docs, add a minor changeset and run `pnpm check`. The existing local Playground is the scratch app for symbol and interval behavior; acceptance has not yet been run.
