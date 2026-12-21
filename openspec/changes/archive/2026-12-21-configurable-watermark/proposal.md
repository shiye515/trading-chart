# Proposal

## Why

The chart has no configurable watermark, so applications cannot show their own unobtrusive chart attribution or branding. Add a generic text-only option while keeping the clean-room UI free of third-party names and logos.

## What Changes

- Add optional `watermark` text, hidden by default when omitted or empty.
- Render the text as a low-contrast, non-interactive overlay inside the plot area in light and dark themes; keep it separate from price, volume, axes, drawings and legends.
- Document the prop and test default, visible and theme behavior.
- `@shiye515/trading-chart`: public prop addition with a minor changeset; no manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: render optional generic text watermark within the plot.
- `packaging/npm-package`: expose the watermark prop in package declarations.

## Impact

Affects `TradingChartProps`, the Canvas renderer, ESM/CommonJS type fixtures, visual tests, README and a changeset.

## Non-Goals

- Image, SVG, HTML, clickable or positioned watermark configuration.
- Any third-party brand name, trademark or logo in product UI.
