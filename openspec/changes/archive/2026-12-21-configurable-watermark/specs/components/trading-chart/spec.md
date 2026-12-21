# Spec Delta

## ADDED Requirements

### Requirement: Display an optional generic text watermark
`TradingChart` SHALL accept optional `watermark` text. When omitted or empty, it SHALL render no watermark. When non-empty, it SHALL render the text as a low-contrast, non-interactive overlay inside the plot area in light and dark themes. The watermark SHALL not alter chart data, scales, hit testing or pointer/keyboard interactions.

#### Scenario: Watermark is omitted or empty
- **WHEN** `watermark` is omitted or an empty string
- **THEN** no watermark text is visible

#### Scenario: Display configured watermark across themes
- **WHEN** non-empty `watermark` text is supplied and the chart uses either theme
- **THEN** the text is visible with low contrast inside the plot and remains independent of chart interactions

#### Scenario: Update watermark text
- **WHEN** the `watermark` prop changes while the chart is mounted
- **THEN** the visible watermark updates to the new text without changing the viewport
