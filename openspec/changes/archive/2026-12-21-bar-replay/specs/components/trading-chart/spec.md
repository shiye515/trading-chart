# Spec Delta

## MODIFIED Requirements

### Requirement: Bar Replay data visibility
Bar Replay SHALL start at the leftmost currently visible primary bar and hide all later primary bars while replay is active. Indicators and comparison series SHALL not expose values later than the replay cursor. Exiting replay SHALL restore the full loaded series and the viewport captured on entry. Replay SHALL be disabled when fewer than two bars are loaded.

#### Scenario: Start and exit replay
- **WHEN** the user starts Bar Replay
- **THEN** the chart shows data through the leftmost visible bar and saves the current viewport; exiting shows the full series and restores that viewport

#### Scenario: Playback end
- **WHEN** the replay cursor reaches the final loaded bar
- **THEN** playback pauses and remains in replay mode until exited

#### Scenario: Interval or symbol change
- **WHEN** the symbol or interval changes during replay
- **THEN** replay exits and the new series is shown in full

### Requirement: Bar Replay controls
While replay is active, the toolbar SHALL provide play, pause, one-bar step and exit controls. Play SHALL advance one bar per second; step SHALL advance exactly one bar and leave playback paused.

#### Scenario: Play and pause
- **WHEN** play is selected during replay
- **THEN** the cursor advances once per second until paused or the final loaded bar is reached

#### Scenario: Single-step
- **WHEN** the replay is paused and the user steps
- **THEN** exactly one additional bar becomes visible and replay remains paused

#### Scenario: Pause
- **WHEN** the user pauses active playback
- **THEN** the cursor stops advancing and the replay controls remain available
