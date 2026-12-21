# Spec Delta

## ADDED Requirements

### Requirement: Time axis context menu
Right-clicking inside the time-axis band SHALL suppress the browser menu and open the existing `Time scale` menu at the pointer. The menu SHALL provide Reset chart view and Go to date. Right-clicking elsewhere outside the price axis, time axis or data plot SHALL retain native browser behavior.

#### Scenario: Open on the time axis
- **WHEN** the user right-clicks the time-axis band
- **THEN** the browser menu is suppressed and the accessible Time scale menu opens near the pointer within the viewport

#### Scenario: Reset from the time-axis menu
- **WHEN** the user selects Reset chart view
- **THEN** the menu closes, the default horizontal view is restored, and the active range and crosshair are cleared without changing symbol, interval, style or price-scale settings

#### Scenario: Go to date from the time-axis menu
- **WHEN** the user selects Go to date
- **THEN** the menu closes and the existing Go to date dialog opens

#### Scenario: Preserve other context menus
- **WHEN** the user right-clicks the price axis or a data-plot area
- **THEN** the price-axis or chart-body context menu opens respectively, and the Time scale menu does not open

#### Scenario: Keyboard dismissal and touch
- **WHEN** the Time scale menu is open and the user navigates with arrow keys or presses Escape, or opens the menu with the existing time-axis long-press gesture
- **THEN** the shared menu keyboard behavior applies, Escape returns focus to the chart, and touch behavior remains available
