# Spec Delta

## MODIFIED Requirements

### Requirement: Step through Bar Replay with arrow keys
When Bar Replay is active and the plot has keyboard focus, unmodified `ArrowLeft` and `ArrowRight` SHALL move the replay cursor by exactly one loaded bar backward or forward. Keyboard stepping SHALL pause playback first, clamp at the loaded-data boundaries without exiting Replay, and SHALL not choose a bar while Replay start selection is active.

#### Scenario: Step backward with the keyboard
- **WHEN** Bar Replay is active and the focused plot receives `ArrowLeft`
- **THEN** the replay cursor moves back exactly one loaded bar and playback is paused

#### Scenario: Step forward with the keyboard
- **WHEN** Bar Replay is active and the focused plot receives `ArrowRight`
- **THEN** the replay cursor moves forward exactly one loaded bar and playback is paused

#### Scenario: Clamp keyboard replay steps
- **WHEN** keyboard stepping reaches either end of loaded replay bars
- **THEN** the cursor remains at that end and Replay stays active

#### Scenario: Ignore arrows during replay selection
- **WHEN** Bar Replay is waiting for a start bar and the focused plot receives an arrow key
- **THEN** selection remains active and no bar is chosen
