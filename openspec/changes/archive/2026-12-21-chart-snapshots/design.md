# Design

## Context

See proposal.md for the motivation and the delta spec for externally visible behavior. `TopToolbar` currently renders the Snapshot button disabled. The chart renderer paints the visible plot into `mainRef` and its transparent interaction layer into `overlayRef`; both canvases use physical pixels scaled for the device pixel ratio. The legend and event markers are HTML overlays, which the user has explicitly excluded from this snapshot scope.

The v32 snapshot documentation describes a toolbar menu with Download image and Copy image options, plus separate server-backed sharing options. These are behavior references only: [Snapshots, v32](https://www.tradingview.com/charting-library-docs/v32/ui_elements/Snapshots/).

## Goals / Non-Goals

**Goals:** Export the current canvas-rendered chart at its existing physical resolution, offer local PNG download and clipboard copy, and report unsupported or failed operations without disturbing the chart.

**Non-Goals:** Capture toolbar/dialog HTML, the HTML legend or event-marker overlay; upload or share snapshots; add PDF, JPEG or watermark customization; persist snapshots.

## Decisions

### Composite the existing canvas layers with browser Canvas APIs

Create one temporary canvas sized to the main chart canvas, draw the main canvas first and the transparent overlay second, then call `toBlob` with `image/png`. This preserves the current rendered series, axes, indicators, drawings and crosshair at device-pixel resolution. The new canvas is local to the user action and is not retained after export.

Alternative: use a DOM-to-image package to capture the full plot including HTML overlays. Rejected for this slice because the selected scope is canvas-only and the package would add a runtime dependency and bundle weight. If the scope later expands to include legend/marks, revisit this decision.

### Use one PNG Blob for download and copy

Both menu actions use the same generated `Blob`. Download creates a temporary object URL and activates a download link; Copy writes an `image/png` `ClipboardItem` through the browser Clipboard API. Revoke the object URL after the download action. The menu disables Copy image if the runtime lacks `ClipboardItem` or `navigator.clipboard.write`.

Alternative: produce a base64 data URL. Rejected because it duplicates the image in memory and is less convenient for clipboard writes. Server-backed links are deferred and are not called.

### Reuse the shared menu and expose operation status

Implement the two actions as menu items using the existing menu primitive. Keep browser API checks after client mount or at action time so server rendering never reads `window` or `navigator`. Report conversion, download-preparation or clipboard failures in an accessible status message; a failed action must not mutate chart state.

### Implementation verification

The reference behavior is verified from the v32 documentation, but the composite PNG output and clipboard permission path have not been run in a scratch browser during this planning phase. The apply tasks add isolated compositing tests and a Playground browser check for actual PNG download and clipboard support; unsupported clipboard behavior remains covered with a stubbed API.

## Risks / Trade-offs

- [Canvas conversion can fail or return no blob] → keep the chart unchanged and show a retryable status message.
- [Clipboard API is unavailable or permission is denied] → disable Copy when unsupported; catch write failures and report them.
- [High device-pixel ratio increases temporary memory] → allocate only one composite canvas at the existing physical canvas size and release it after blob creation.
- [The resulting PNG omits HTML legend/marks] → this is the selected canvas-only scope; document the boundary and keep the capture helper isolated for later extension.

## Migration Plan

No migration, public API or package-manifest change. Add a minor changeset for the toolbar feature; consumers who do not use the Snapshot button require no changes.
