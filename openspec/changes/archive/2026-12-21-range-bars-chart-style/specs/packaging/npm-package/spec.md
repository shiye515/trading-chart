# Spec Delta

## ADDED Requirements

### Requirement: Public Range style and size option
包根的 ESM 与 CommonJS 声明 SHALL 在 `ChartStyle` 中包含 `'range'`，并将 `TradingChartProps.rangeBarSizePercent` 暴露为可选 number。

#### Scenario: 两种模块模式下类型检查 Range
- **WHEN** 包使用者将 `chartStyle: 'range'` 和可选 `rangeBarSizePercent` 传给 `TradingChart`
- **THEN** 样式值和 range-size 属性均通过 ESM 与 CommonJS 声明的类型检查
