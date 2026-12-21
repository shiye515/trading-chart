# Spec Delta

## MODIFIED Requirements

### Requirement: Bar Replay controls
While replay is active, the toolbar SHALL provide play, pause, one-bar step, exit and an accessible speed selector. The selector SHALL offer `0.25×`, `0.5×`, `1×`, `2×`, `4×` and `8×`, defaulting to `1×` and retaining its selection across replay sessions in the same chart. Playback SHALL advance one bar every `1000 / speed` milliseconds. Changing speed while playing SHALL affect the next scheduled step. Step SHALL advance exactly one bar and leave playback paused.

#### Scenario: Default speed and options
- **WHEN** replay begins
- **THEN** the speed selector shows `1×` and offers the six supported speeds

#### Scenario: Play and pause
- **WHEN** play is selected during replay at `1×`
- **THEN** the cursor advances once per second until paused or the final loaded bar is reached

#### Scenario: Change speed during playback
- **WHEN** the user changes speed from `1×` to `2×` while playback is active
- **THEN** the next step occurs after 500 milliseconds, and following steps continue at that rate

#### Scenario: Single-step
- **WHEN** the replay is paused and the user steps
- **THEN** exactly one additional bar becomes visible and replay remains paused regardless of the selected speed

#### Scenario: Pause
- **WHEN** the user pauses active playback
- **THEN** the cursor stops advancing and the replay controls remain available
