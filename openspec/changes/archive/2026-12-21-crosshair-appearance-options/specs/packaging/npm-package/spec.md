# Spec Delta

## ADDED Requirements

### Requirement: 公开十字光标外观属性
包根的 ESM 与 CommonJS 声明 SHALL 将 `TradingChartProps.crosshairColor` 暴露为可选 string，并将 `TradingChartProps.crosshairLineStyle` 暴露为可选的 `'solid' | 'dashed' | 'dotted'`。

#### Scenario: 两种模块模式下类型检查十字光标属性
- **WHEN** 包使用者向 `TradingChart` 传入 `crosshairColor` 或支持的 `crosshairLineStyle`
- **THEN** 两个属性均可通过 ESM 与 CommonJS 声明的类型检查
