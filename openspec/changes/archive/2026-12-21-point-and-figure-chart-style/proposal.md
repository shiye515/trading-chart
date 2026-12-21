# Proposal

## Why

图表样式菜单目前没有 Point & Figure，价格驱动样式仍缺少 X/O 列图。

## What Changes

- 新增 `pointAndFigure` 样式和两个可选 `TradingChartProps`：`pointAndFigureBoxSizePercent`（默认 1%，有效 0.1–50）与 `pointAndFigureReversalBoxes`（默认 3，整数 2–10）；无效值使用默认值。
- 按源收盘价生成 X/O 列；box size 在首个有效收盘处确定并保持不变，反向变动达到配置 box 数才开始新列。
- 列以产生成箱的源 bar 时间对齐；原始 OHLCV、Datafeed 和指标输入保持不变。
- `@shiye515/trading-chart` 公共 API 增量更新；不改 published manifest 或增加依赖。更新 README、ESM/CommonJS 类型 fixture，并增加 minor changeset。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：提供 Point & Figure 样式与 X/O 列生成行为。
- `packaging/npm-package`：公开样式和 box/reversal 属性类型。

## Impact

涉及 ChartStyle、价格驱动序列转换、renderer、样式菜单、价格定标、package 类型测试、README 和 changeset。

## Non-Goals

- ATR 或传统固定价差 box-size 模式，以及盘中 high/low 路径推断。
- 新增设置对话框、Datafeed 请求或修改源 bars/指标数据。
