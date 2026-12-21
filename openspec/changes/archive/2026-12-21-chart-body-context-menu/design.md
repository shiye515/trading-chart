# Design

## Context

See the chart-body context-menu delta. The chart already has a shared `Menu` primitive, a price-axis context menu, Object Tree and Settings dialogs, Text drawing mode, and drawing visibility/removal state.

## Goals / Non-Goals

**Goals:**

- Add a pointer-positioned menu only inside the plot rectangle, including indicator panes.
- Preserve the existing price-axis context menu.
- Reuse existing chart actions and menu keyboard/focus behavior.
- Keep the browser menu available outside the supported plot zones.

**Non-Goals:**

- Alerts, trading actions or new drawing types.
- Changing the time-axis menu or toolbar controls.
- Adding new public props.

## Decisions

1. **Use the shared Menu primitive.** Pass viewport coordinates from the context-menu event; the primitive clamps the menu to the viewport, handles outside click/keyboard dismissal and returns focus to its anchor.

2. **Anchor focus to the chart root.** Make the root group programmatically focusable (`tabIndex=-1`) and use its ref for the context menu so focus remains within the chart after dismissal.

3. **Give axis handling precedence.** Route right-clicks on the price-axis band to the existing PriceScaleMenu. Only prevent the native browser menu when the pointer is inside the plot x-range and data-pane y-range.

4. **Reuse existing actions.** Reset view uses the same fit/clear-range behavior as double-click; Object Tree/Settings open their existing dialogs; Add text note selects the existing Text tool; hide and remove actions update the existing drawing state.

## Risks / Trade-offs

- [Risk] A menu opened near a viewport edge could be clipped. → Reuse the shared clamped context-menu positioning and test edge placement.
- [Risk] Focusing a non-button chart element may not work consistently. → Set the root group to `tabIndex=-1` and test focus restoration.
- [Trade-off] The menu only offers implemented chart actions. → Defer alerts and other unsupported commands.

## Migration Plan

Add a small `ChartContextMenu` component, connect it to the overlay pointer event, add component/root tests and README documentation, then run `pnpm check`. No saved-layout or package type migration is required.
