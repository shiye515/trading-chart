# Proposal

## Why

当前样式菜单已包含 Renko、Kagi 和 Point & Figure，仍缺少按固定价格跨度生成 bar 的 Range 样式。

## What Changes

- 新增 `range` ChartStyle 和可选 `TradingChartProps.rangeBarSizePercent`；默认 1%，有效范围 0.1–50，span 根据首个有效收盘价确定并在序列内固定。
- 按源收盘价每跨过一个完整 span 生成一根 Range bar；一个 source bar 可生成多根，反向移动不需要额外 reversal boxes。
- 派生 bars 保留有序 source-time 映射；源 volume 只分配一次，原始 bars 与指标输入保持不变。
- `@shiye515/trading-chart` 公共 API 增量更新，不改 published manifest 或依赖；补 ESM/CommonJS 类型测试、README 和 minor changeset。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：提供 Range 样式与 source-close 生成/时间对齐行为。
- `packaging/npm-package`：公开样式与 range-size prop 类型。

## Impact

涉及 ChartStyle、价格跨度转换、样式菜单、renderer、价格定标、package 类型 fixture、README 和 changeset。

## Non-Goals

- ATR/绝对价格跨度模式，或用 source high/low 推断盘中顺序。
- 修改源 bars/指标输入或新增 Datafeed 请求。
