# Design

## Context

See proposal.md and the modified specs for visible behavior. `LayoutStateInput` currently captures chart settings, indicators and drawings but not the `lineStyleDefaults` held in TradingChart component state. Layout parsing supports optional compatibility fields without changing `LAYOUT_SCHEMA_VERSION`.

## Goals / Non-Goals

**Goals:**

- Include non-empty per-line-tool style defaults in saved chart layouts.
- Restore the saved map when that layout is applied and clear current overrides when loading a layout without it.
- Validate keys against supported line tools and values against the existing drawing style contract.

**Non-Goals:**

- Persist defaults globally outside chart layouts or into workspace-wide settings.
- Change drawing objects, their history, or layout schema version.

## Decisions

1. **Add an optional `drawingStyleDefaults` map to layout state.** Key it by supported `LineStyleDrawingType` and store complete `DrawingStyle` values. Optional absence means no overrides. Saving with no overrides omits the field. Changing the schema version was rejected because the optional field can be added compatibly.

2. **Validate the map at parse time.** Accept only supported line-tool keys; each value must have a valid CSS color, positive finite width and valid Solid/Dashed/Dotted pattern. Reject malformed maps as invalid saved layout data. Legacy layouts without the map parse to an empty map.

3. **Capture and restore defaults with the layout transaction.** `captureLayoutState` includes the current map; the layout restore commit replaces component-local defaults with the restored map, including an empty map for old layouts. This prevents defaults from a previously loaded layout leaking into the next one. Grid workspace layouts use the existing per-chart layout capture/restore path.

4. **Keep defaults separate from DrawingState history.** Saving and restoring layout defaults does not alter existing drawing styles or add drawing-history steps. This preserves the distinction between saved tool preferences and per-object styles.

## Risks / Trade-offs

- [Risk] A corrupt map could apply a style to an unsupported tool. → Validate type keys and style values before accepting the whole layout.
- [Risk] Loading a legacy layout while current defaults exist could leak those defaults. → Always replace the map on restore; absence clears it.
- [Trade-off] Empty defaults are omitted from serialized data. → This keeps layouts compact; parse treats absence as an empty override map.

## Migration Plan

Add the optional layout field and parser validation/defaulting, then include it in `TradingChart` capture and restore. Test two layouts with distinct tool defaults, reset-and-save, legacy restore clearing, and per-chart grid layout round trips. Update README and add a minor changeset; run package/full checks, sync specs, validate and archive before another change. No scratch consumer project was run because the public API and dependency graph do not change; behavior will be checked in existing layout and chart tests.
