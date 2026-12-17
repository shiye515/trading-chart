# Design

## Context

See proposal.md for motivation and the delta spec for observable behavior. `TradingChart` currently handles a single pointer with `dragClientX`, axis drag and drawing drag state. It captures pointers, cancels previews on `pointercancel`, and sets `touch-action: none` on the overlay. Existing CSS already scrolls top/bottom toolbars at narrow container widths, wraps the legend and expands dialogs on small screens, but it has no multi-pointer gesture state or compact touch legend. The official [Mobile app development guide](https://www.tradingview.com/charting-library-docs/latest/mobile_specifics.md#1) describes touch gestures, compact mobile details and navigation controls; the [Featuresets guide](https://www.tradingview.com/charting-library-docs/latest/customization/Featuresets.md) describes related mobile behaviors. These are behavior references only, not code sources. The exact current-vs-v32 mobile differences and live library behavior were not verified during planning.

## Goals / Non-Goals

**Goals:** Add the selected mobile interactions while preserving desktop mouse behavior, drawing integrity, viewport anchoring and local/offline data flow. Keep all chart-owned touch handling inside the chart surface and retain access to existing toolbar actions at narrow widths.

**Non-Goals:** Native app wrappers, a new public featureset/configuration API, browser-wide scroll locking, market-data changes, or new drawing/indicator types.

## Decisions

### Use Pointer Events for all input

Extend the existing Pointer Events path and track active touch pointers by `pointerId`. Reuse its pointer capture and cancellation model so mouse, pen and touch share coordinate conversion and drawing state. A separate `touchstart`/`touchmove` implementation was rejected because it would duplicate mouse logic and can produce synthetic mouse events after touch.

### Give pinch priority over single-pointer actions

A first touch continues through the existing one-finger pan, axis-drag or drawing path. When a second touch enters the plot, cancel an uncommitted drawing preview and any active one-pointer drag, then snapshot the two-point distance and midpoint time. Pinch changes the visible time window around that midpoint; releasing either pointer clears pinch state and never creates a drawing. The design uses CSS-pixel coordinates so device-pixel ratio does not alter gesture distance.

### Use bounded touch thresholds

Treat a stationary press of at least 500ms with no more than 8 CSS pixels of movement as a long press. Treat two taps on the same drawing within 350ms and 24 CSS pixels as a double tap. These thresholds are implementation defaults, not claims from the reference docs; unit and browser tests will check that ordinary drags are not mistaken for taps.

Alternative: use `userAgent` strings or a public mobile-mode prop. Rejected because Pointer Events provide the actual input type and `pointer: coarse`/viewport media queries cover responsive presentation without expanding the package API.

### Keep navigation controls in an on-demand overlay

Show Zoom in, Zoom out, Scroll left and Scroll right controls when a touch user taps the time scale. Each action reuses the chart viewport calculations; the controls disappear after an action or an outside tap. An always-visible control row was rejected because it would consume plot space on small screens.

### Compact only the mobile presentation

Use a touch-capable, narrow layout to show close/change by default and reveal OHLC, volume and indicator values in tracking mode. Keep toolbar groups horizontally scrollable, the drawing rail vertically reachable/collapsible, and dialogs sized to the viewport. Desktop hover, legend and mouse behaviors remain intact.

### Preserve page scrolling outside the chart

The plot owns gestures that begin inside its interactive surface; surrounding page content and toolbar areas retain native scrolling. No document-level `preventDefault` or body scroll lock is added. This keeps the chart usable inside a scrolling React page without stealing unrelated gestures.

### Reuse existing menus and local state

Long press on the price axis opens the existing price-scale menu; long press on the time axis opens a small menu for Reset chart view and Go to date. Touch tracking reuses the existing crosshair and legend update path. Double-tapping an unlocked drawing enters a temporary vertical-only move gesture that preserves its UTC time anchors.

Alternative: create separate canvas renderers or a touch-only data model. Rejected because current drawing, scale and time-window state already own these actions.

## Risks / Trade-offs

- [Pinch, drawing and pointer-capture sequences can overlap] → second-pointer entry cancels an uncommitted drawing gesture; test pointer-up, pointer-cancel and pointer-leave paths.
- [Long presses may fire during slow drags] → cancel the timer after the movement threshold and only open axis menus for long presses that begin on an axis.
- [Touch controls can cover time labels] → anchor controls within the time-scale region, dismiss on selection/outside tap, and inspect 390×844 and 768×1024 layouts.
- [Responsive rules may hide useful information] → compact only the data details on touch layouts; preserve symbol, interval, close/change, command access and tracking-mode values.
- [Page scroll can conflict with chart gestures] → assign gestures only to the plot, leave surrounding elements native, and verify with a scrolling Playground container.

## Migration Plan

No migration, public API or dependency change. Add a minor changeset and update the README. The official guide and current source inspection informed this plan, but no mobile behavior was prototyped in a scratch project during planning. Apply acceptance will verify gestures with synthetic pointer sequences and manual browser device emulation; the local library remains the code-under-test.
