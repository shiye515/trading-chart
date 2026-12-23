# Design

## Context

See proposal.md and the modified requirements for user-visible behavior. `DrawingStyle` currently stores color and width; layout parsing validates those fields but has no line pattern. Line renderers set dash arrays locally, and some non-line patterns (for example pattern necklines) are intentionally dashed already.

## Goals / Non-Goals

**Goals:**

- Store solid/dashed/dotted with the selected line drawing.
- Apply the selected pattern to each supported line path while preserving previews and non-line drawing patterns.
- Load legacy layouts as solid without changing their anchors, colors or widths.

**Non-Goals:**

- Add pattern settings to Brush, Highlighter, markers, shapes, positions or annotations.
- Change opacity, fill, arrowheads or public APIs.

## Decisions

1. **Add an optional `DrawingStyle.lineStyle`.** Use the values `solid`, `dashed` and `dotted`. The field stays optional at the TypeScript boundary so existing drawing objects remain source-compatible; new drawing creation and layout parsing normalize it to `solid`. A required field was rejected because every existing object literal and consumer would need an immediate migration.

2. **Centralize supported line types and dash mapping.** Share one predicate for the existing Line tool types between Object Tree and renderer. Map Solid to `[]`, Dashed to `[6, 4]`, and Dotted to `[1, 3]`. Apply those arrays only to supported line strokes. ArrowLine keeps its filled arrowhead; Double Curve applies the chosen pattern to both paths. Existing dashed preview styling overrides the committed pattern while a drawing is incomplete.

3. **Extend the existing inline editor.** Add a labelled Line pattern select beside color and width. Saving passes all three style values through the existing drawing-history update; Cancel makes no update. The editor defaults an absent style to Solid.

4. **Normalize layout compatibility.** When loading a layout with no `lineStyle`, set Solid. Reject an explicitly unknown value. Serialize the normalized field with new or re-saved layouts; no layout version bump is needed because older files remain valid.

## Risks / Trade-offs

- [Risk] A broad renderer change could alter established dashed patterns on non-line drawings. → Gate custom patterns by the shared supported-line predicate and leave other drawing branches unchanged.
- [Risk] Tiny dots can look like a continuous stroke at wider widths. → Keep a short fixed dot interval and verify all supported widths in renderer tests.
- [Trade-off] Preview remains dashed even when the chosen committed pattern differs. → This preserves the existing visual distinction between a pending drawing and a committed object.

## Migration Plan

Add the pattern union/predicate and legacy-layout normalization, then wire the select into Object Tree and the history callback. Apply patterns to each supported line renderer without changing other tools. Test all three patterns, double-path rendering, undo/redo, cancel, and legacy/new layout round trips. Update README and add a minor changeset; run package/full checks, sync specs, validate and archive before another change. No scratch consumer project was run because no public API or dependency changes; behavior will be verified in the existing renderer and chart suites.
