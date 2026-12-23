# Spec Delta

## MODIFIED Requirements

### Requirement: 磁吸与批量对象状态
The drawing toolbar SHALL offer Off, Weak Magnet and Strong Magnet. Off preserves pointer price; Weak snaps a created or edited anchor to the pixel-nearest OHLC price on the nearest visible bar within 8 CSS px; Strong snaps to its pixel-nearest OHLC price regardless of vertical distance. Whole-object movement retains its translation behavior. Lock all, hide all and clear all retain their existing object-state behavior.

#### Scenario: OHLC 磁吸
- **WHEN** Weak Magnet is active and an anchor is placed or edited near a visible bar's high within 8 CSS pixels
- **THEN** its price is anchored to that high; when no OHLC value is within the tolerance, the pointer price is kept

#### Scenario: Strong Magnet snaps regardless of pointer distance
- **WHEN** Strong Magnet is active and an anchor is placed or edited far from the nearest visible bar's OHLC prices
- **THEN** its price is anchored to the pixel-nearest Open, High, Low or Close value of the nearest visible bar

#### Scenario: Magnet Off preserves free pointer placement
- **WHEN** Magnet Off is active and an anchor is placed or edited
- **THEN** its price follows the pointer without OHLC snapping

#### Scenario: 批量控制
- **WHEN** hide all drawings, then show all and clear all
- **THEN** objects are hidden, restored visible, and finally absent from the main chart and Object Tree
