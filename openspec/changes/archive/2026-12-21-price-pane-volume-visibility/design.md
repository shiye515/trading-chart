# Design

## Context

The chart already has `showVolume` for the legend's Status line value; it is stored in layout state and must remain independent. The translucent histogram at the bottom of the price plot is drawn unconditionally. Layout state schema version 1 currently requires `showOHLC`, `showChange` and `showVolume` and rejects a missing field, so the new preference needs a backwards-compatible default at parse time.

## Goals / Non-Goals

**Goals:**

- Add a per-chart setting that hides/shows only the main price-pane volume histogram.
- Preserve the current default and older layout behavior.
- Keep separate Volume-study output, legend volume, price bars, viewport and scales unchanged.

**Non-Goals:**

- A public React prop or package API for the preference.
- Changing volume colors, height, calculation or chart-style volume behavior.

## Decisions

1. **Store a distinct `showVolumeOverlay` preference.** Keep `showVolume` as the existing legend/status-line preference. Reusing it was rejected because users may want volume values in the legend while hiding the histogram, or the opposite.

2. **Expose the setting on `Status line`.** Add a labeled checkbox `Show volume bars in price plot` beside `Show volume`. A separate tab or toolbar button was rejected as redundant for a display preference.

3. **Pass a renderer flag and guard only the histogram painter.** Apply the flag around the main-pane volume bar loop; leave price drawing and separate indicator panes untouched. This also handles chart styles that share the existing main volume underlay behavior.

4. **Default missing layout fields to visible.** Keep schema version 1 and parse absent `showVolumeOverlay` as `true`, matching layouts saved before this option existed. Serialize the field for newly saved layouts.

## Risks / Trade-offs

- [Risk] Similar names for legend and plot volume could confuse users. → Use separate labels and tests demonstrating independent state.
- [Risk] Existing layouts omit the new field. → Apply `true` on parse rather than rejecting the layout or changing schema version.
- [Trade-off] The option is stored with the existing Status line preferences despite controlling a plot layer. → Keep it in Status line so all chart display checkboxes remain discoverable together.

## Migration Plan

Add the chart state/default/layout field with a backwards-compatible parser, wire the setting through `SettingsDialog` and main renderer, add tests for independent legend/overlay state and old/new layouts, document it in README and run `pnpm check` plus strict OpenSpec validation. No scratch project has been run.
