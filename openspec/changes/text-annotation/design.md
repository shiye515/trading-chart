# Design

## Context

See `proposal.md` and the delta spec. Existing drawings share UTC time/raw-price anchors, Canvas rendering, hit testing, object-tree controls, history and layout serialization. The left toolbar currently disables Annotation tools; the layout parser validates every drawing type and its anchor count.

## Goals / Non-Goals

**Goals:**

- Add plain text as one anchored drawing type and reuse current selection, move, lock, hide, delete, history and layout behavior.
- Provide an accessible editor for both placement and later text editing.
- Keep text content literal and independent from time-series data.

**Non-Goals:**

- Rich text, font/color controls, callouts, icon sets or remote annotations.
- A new public prop or external storage service.

## Decisions

1. **Extend the drawing object model with a single-anchor `text` type.** The anchor stores UTC time and raw price; text content is a separate plain-string field. This was chosen over an overlay-only note because reusing `DrawingObject` gives selection, history, object-tree state and layout persistence consistently.

2. **Open a modal editor after a chart click.** The Text tool captures the pointer's data anchor and opens an accessible textarea dialog. Save commits a nonempty value; Cancel/Escape leaves no object and returns Cursor. `window.prompt` was rejected because it is not accessible or controllable in tests.

3. **Edit existing content through Object tree.** A text row exposes an Edit text action. Saving replaces only the text field and records one history step; the existing anchor and object state remain unchanged. Text body hit testing uses its rendered box; dragging the body moves its one anchor.

4. **Render literal wrapped text in Canvas.** Use the existing drawing layer and theme, with a compact background box and the drawing's color. Do not interpret markup. Older layouts remain valid; the new parser accepts one anchor and plain text for the new type. The schema version remains unchanged because the serialized structure only adds an optional field and a new recognized type.

5. **Use the annotation menu for the first supported tool.** The menu contains Text as available; future annotation modes stay disabled. A separate permanent toolbar button was rejected to preserve the existing toolbar group layout.

No isolated scratch project was used. Behavior will be checked with parser/renderer tests and the local Playground after implementation.

## Risks / Trade-offs

- [Risk] Very long text can cover too much of the plot. → Wrap to a bounded width and clip rendering to the plot; preserve the full string in the object.
- [Risk] Older package versions may reject layouts containing the new `text` drawing type. → Keep existing layout content opaque and document the additive behavior; current versions continue loading older layouts.
- [Risk] Text geometry changes with font metrics. → Use a fixed canvas font and derive hit testing from the same wrapping routine used by rendering.

## Migration Plan

No public API or dependency changes. Add the Text tool, editor, renderer and layout validation, plus README guidance and a minor changeset. Existing layouts need no migration; rollback consists of disabling the annotation menu entry and keeping stored objects intact.
