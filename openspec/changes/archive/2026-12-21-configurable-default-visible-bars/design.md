# Design

## Context

The current 650-bar constant is used by `TradingChart` when fitting/default-resetting a viewport and by `useDatafeed` when calculating its initial history target. Synthetic series can contain up to 6,000 bars. The package exports `TradingChartProps` from the component barrel and package root; the Datafeed hook itself is internal.

## Goals / Non-Goals

**Goals:**

- Provide one validated count used consistently by default-fit view and primary Datafeed history loading.
- Preserve 650 as the default and keep explicit `visibleTimeRange` and range-tab behavior authoritative.
- Expose the prop through built ESM/CommonJS declarations.

**Non-Goals:**

- Limiting the supplied data array or changing synthetic generation capacity.
- Changing Go to latest's current-zoom behavior or the durations/counts chosen by range tabs.

## Decisions

1. **Add optional `defaultVisibleBars` with a bounded effective value.** Use integer values from 1 through 6,000; invalid runtime values fall back to 650. The upper bound matches the synthetic history ceiling and bounds default-view rendering expectations. Rejecting the whole chart on an invalid optional value was rejected in favor of the established invalid precision fallback behavior.

2. **Pass the effective value into the primary Datafeed hook.** Replace the hook's direct dependence on the 650 constant with an optional internal count parameter defaulting to 650. Use it when calculating the history goal and default left-edge page window, so Datafeed and viewport are configured together. Keep the public `HistoryRequest` shape unchanged.

3. **Use the same value for default viewport construction.** Replace default-fit/reset calls in `TradingChart` with the effective count. Keep explicit `visibleTimeRange`, range presets and Go to latest's current viewport width on their existing paths. Data shorter than the count remains fully visible, subject to minimum bar width.

4. **Keep the prop out of layout state.** It defines a host-selected default view policy, while saved layouts intentionally do not store viewport bounds. Loading a layout uses the host's current `defaultVisibleBars` when the layout operation requests a default view.

5. **Export via the existing prop barrels and package fixtures.** Add no new named type: test the number prop through both ESM and CommonJS declaration fixtures and add a minor changeset for the public API.

## Risks / Trade-offs

- [Risk] Large defaults on long intervals may require many weekly history pages. → Bound the value at 6,000, keep provider `noData` as the stop condition and document that history may be shorter than requested.
- [Risk] A controlled visible range can need more history than the default count. → Existing explicit-range coverage remains additive and takes precedence over the minimum default count.
- [Trade-off] A manually browsed viewport is not forcibly reset if the prop changes. → Apply the count on mount/default-fit/reset paths so ordinary prop changes do not steal a user's view.

## Migration Plan

Normalize the prop to a 1–6,000 integer or 650 fallback, pass it to default-fit/reset and primary Datafeed history targeting, add package ESM/CJS type coverage, update the full default-view/pan-zoom specs and README, add a minor changeset, and run `pnpm check` plus strict OpenSpec validation. No scratch consumer project has been run.
