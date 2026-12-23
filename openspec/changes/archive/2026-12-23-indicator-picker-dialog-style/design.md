# Design

## Context

See proposal.md and the delta spec. `IndicatorPickerDialog` already uses the shared `Dialog` frame and `.tc-dialog__field`, `.tc-dialog__input` and `.tc-dialog__empty`; its result list and result buttons have no matching rules in the chart stylesheet. Other search dialogs use theme tokens, full-width rows and visible hover/focus states.

## Goals / Non-Goals

**Goals:** Bring the indicator result rows into the existing dialog visual system in both themes and keep the result list usable on narrow screens.

**Non-Goals:** Change dialog behavior, indicator data, keyboard semantics, shared dialog dimensions or other dialogs.

## Decisions

### Add focused rules for indicator picker results

Use component-scoped selectors in the existing chart stylesheet. Give the list bounded height and vertical overflow; render each result as a full-width, borderless button with inherited text, theme hover background, and visible keyboard focus. Style the pane classification as muted secondary text. This follows the existing Quick Search row treatment and keeps the indicator name/classification layout distinct. Replacing result buttons with the Quick Search listbox pattern was rejected because it would change established picker semantics and accessibility roles.

### Reuse shared dialog controls

Keep the existing common dialog frame, search field, and empty state classes. Adding a parallel modal or duplicating shared CSS was rejected because the Dialog already owns backdrop, header, focus treatment and narrow-screen framing.

### Verify in the existing project

Add selector-presence coverage to `styles.test.ts`, preserve behavior coverage in `IndicatorPickerDialog.test.tsx`, and inspect the actual picker in light/dark and narrow viewport browser modes. No scratch project was run; these selectors depend on this package's injected stylesheet and will be verified in the existing Playground.

## Risks / Trade-offs

- [A long result list may compete with the dialog body for height] → Bound and scroll only the results area so search stays available.
- [Theme selectors may appear correct in unit tests but differ in browser rendering] → Inspect both themes in the Playground at desktop and narrow viewport sizes.

## Migration Plan

No migration. The styling change is backward-compatible and needs a patch changeset. Removing the result-specific rules restores the current default button rendering.
