# Design

## Context

See `proposal.md` and the two delta specs. `TradingChart` keeps active indicator configs as definition ids, inputs and instance ids; `normalizeIndicatorConfig` validates and normalizes them against definitions registered in the current chart. `layoutStorage` already provides an optional asynchronous adapter and a versioned localStorage implementation.

## Goals / Non-Goals

**Goals:**

- Reuse the existing indicator normalization and controlled/uncontrolled update path when applying a template.
- Store a reusable template independently from chart layouts and calculated indicator results.
- Allow applications to replace the browser-backed store with an async memory or server adapter.

**Non-Goals:**

- Synchronize templates between devices or provide a remote template marketplace.
- Serialize active template library records into chart layouts.

## Decisions

1. **Use a dedicated async `IndicatorTemplateStorage` adapter.** Its `list`, `get`, `save` and `delete` operations mirror the chart's existing `LayoutStorage` pattern. `TradingChart` accepts `indicatorTemplateStorage`; omitted selects a versioned localStorage adapter, `null` disables the button, and a supplied adapter owns persistence. Reusing `LayoutStorage` was rejected because templates and complete chart layouts are distinct records with different UI and retention semantics.

2. **Persist definitions and inputs, not instance identity or calculations.** A template entry contains `definitionId` and normalized input values. Applying builds fresh instance ids and passes configs through `normalizeIndicatorConfig`. This avoids duplicate instance ids and prevents stored computation results from becoming stale.

3. **Apply only definitions registered in the current chart.** Missing definitions are skipped with a warning; if no entries remain, preserve the active indicator list. A remote lookup or automatic installation of custom code was rejected for safety and because the library has no remote indicator service.

4. **Use one accessible manager dialog.** The toolbar opens a dialog that lists templates, applies, renames and deletes them, and saves the current nonempty indicator list. Duplicate names are rejected (case-insensitively); storage errors remain in the dialog and do not alter active indicators. Separate per-row menus were rejected to keep keyboard/focus behavior consistent with existing dialogs.

5. **Respect controlled indicator state.** Applying a template uses the same `setIndicatorConfigs` path as the indicator picker. Controlled charts only receive `onIndicatorsChange`; uncontrolled charts update local state. The template operation does not create drawing history.

## Risks / Trade-offs

- [Risk] Browser storage may be unavailable, corrupt or full. → Resolve it safely; disable templates when no adapter exists and show read/write failures without affecting the chart.
- [Risk] A template may reference custom definitions absent from another chart. → Skip unavailable entries, explain the issue and leave the chart unchanged if none can be applied.
- [Trade-off] The default browser adapter shares a template library across charts in the same origin. Applications needing per-user or per-workspace isolation can inject a custom adapter.

## Migration Plan

Add an optional prop and exported storage types/factory; existing chart consumers remain unchanged. Add a minor changeset. The Playground supplies a memory adapter so manual acceptance does not write templates to browser localStorage.
