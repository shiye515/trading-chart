# Design

## Context

See the proposal and component/package spec deltas. `renderMain` draws the static Canvas layer; `TradingChart` passes renderer input from props, while the existing overlay Canvas handles transient pointer layers. The watermark must remain separate from hit testing and chart state.

## Goals / Non-Goals

**Goals:**

- Keep the public API to one optional string prop.
- Draw generic text inside the plot in a stable, unobtrusive location across themes.
- Redraw immediately when the text prop changes, without resetting the viewport.

**Non-Goals:**

- Image assets, HTML/SVG content, arbitrary coordinates, font/color customization or persistence in chart layouts.

## Decisions

1. **Use an optional `watermark?: string` prop.** Omitted and empty strings both disable rendering. This makes the feature opt-in and avoids introducing a separate enabled flag or configuration object for a single value; the configuration object alternative would add API surface without a second setting.

2. **Draw it on the main Canvas plot layer.** Pass the prop through `MainRenderInput` and draw clipped, low-opacity text after the chart's price/grid content but before axis labels, using theme colors with reduced alpha. The pointer overlay Canvas was rejected because it redraws transient interaction state and would couple watermark rendering to hit testing.

3. **Use a fixed centered placement.** Center the text in the price plot, where it remains visible across data and viewport changes. Arbitrary anchor placement was rejected because it expands the public API and introduces collision/position semantics beyond the requested generic attribution.

4. **Keep renderer state ephemeral.** The string comes directly from props on every redraw and is not stored in saved layouts or synchronized between grid panels; each chart can provide its own watermark.

## Risks / Trade-offs

- [Risk] Long text can obscure price content. → Use low opacity, clip to the plot and document that consumers should keep text concise.
- [Risk] Theme-specific colors could be too strong. → Derive a muted color from the current theme and test both theme paths at the renderer/component level.
- [Trade-off] Fixed centered text can overlap chart data. → Do not reserve chart space or change scales; this is an intentional visual overlay.

## Migration Plan

Add the prop and render input, unit-test hidden/visible/theme/update behavior, typecheck ESM and CommonJS declarations, update README and a minor changeset, then run `pnpm check` and strict OpenSpec validation. Renderer behavior has not yet been run in a scratch project.
