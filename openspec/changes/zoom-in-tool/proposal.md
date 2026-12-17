# Proposal

## Why

The left-toolbar Zoom in control is still disabled, so users cannot focus precisely on a chosen chart region. Wheel zoom already changes the time view around a pointer, but it does not provide the direct area selection expected from the toolbar tool.

## What Changes

- Enable Zoom in as a temporary chart interaction mode.
- Let mouse or single-touch drag select a rectangle in the price plot; release fits the visible time range and price range to that selection while preserving the selected axis mode and chart data.
- A short or degenerate drag is a no-op. After a successful selection, Zoom in remains active for repeated area zooms; Escape cancels any preview and returns Cursor, and selecting another tool cancels the preview.
- Keep the selection transient: it does not create a drawing, history step, or layout record. A two-finger pinch cancels an unfinished selection and proceeds with normal pinch zoom.
- No public API or dependency changes; add a minor changeset for the published chart behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: enable the Zoom in toolbar tool and define its area-selection behavior.

## Impact

Affects the left toolbar, pointer/preview handling, viewport and price-scale updates, unit/integration tests, README guidance and Playground acceptance.

## Non-Goals

- Adding other navigation tools or changing wheel, pan, or pinch behavior.
- Persisting the selected rectangle as a drawing or saved setting.
- Changing public component props or indicator/layout storage APIs.
