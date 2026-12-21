# Spec Delta

## ADDED Requirements

### Requirement: Public Point & Figure style and configuration options
包根的 ESM 与 CommonJS 声明 SHALL 在 `ChartStyle` 中包含 `'pointAndFigure'`，并将 `TradingChartProps.pointAndFigureBoxSizePercent` 与 `pointAndFigureReversalBoxes` 暴露为可选 number。

#### Scenario: 两种模块模式下类型检查 Point & Figure
- **WHEN** 包使用者将 `chartStyle: 'pointAndFigure'` 与 box-size/reversal 参数传给 `TradingChart`
- **THEN** 样式值和两个参数均通过 ESM 与 CommonJS 声明的类型检查
