# Spec Delta

## ADDED Requirements

### Requirement: Clear all drawings feedback and cleanup
The Remove all drawing tools toolbar action SHALL be disabled with a specific no-drawings explanation when the chart has no drawing objects. Clearing from the toolbar, chart context menu or Quick Search SHALL remove all objects and selection, cancel pending drawing previews and rectangle placement, request a redraw, and remain reversible as one undo step.

#### Scenario: Empty toolbar state
- **WHEN** the chart has no drawing objects
- **THEN** Remove all drawing tools is disabled and explains that no drawing objects are available

#### Scenario: Clear from a supported entry point
- **WHEN** the user clears all drawings from the toolbar, chart context menu or Quick Search while objects exist
- **THEN** all drawing objects and selection are removed, pending previews and rectangle placement are cancelled, and the chart redraws

#### Scenario: Undo clear all
- **WHEN** the user undoes a clear-all action
- **THEN** the removed drawing objects and their per-object states are restored in one history step

#### Scenario: Clear action preserves global drawing modes
- **WHEN** all drawing objects are cleared
- **THEN** global lock, hide, magnet and stay-in-drawing-mode settings are unchanged
