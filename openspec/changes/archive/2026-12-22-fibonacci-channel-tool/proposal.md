# Proposal

## Why

当前左侧工具栏已有 Fibonacci Fan、Time Zones 和 Trend-Based Fib Extension，但缺少常见的 Fibonacci Channel 三锚点通道工具。

## What Changes

- 在 Fibonacci 工具区新增 `Fibonacci Channel` 绘图入口，并允许通过 Quick Search 启动。
- 用三个 UTC/raw-price 锚点定义基线和偏移；按默认比例 `0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618` 绘制平行 level lines 与比率/价格标签，向右延伸至可见绘图区边缘。
- 支持预览、三锚点编辑、主体移动、命中测试、history、layout persistence、锁定/隐藏/删除以及品种/数据源清理。
- 新增绘图对象种类属于 package 内部行为；不增加公开 prop/type 或依赖。README 说明该工具并添加 minor changeset。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：增加 Fibonacci Channel 工具及绘图生命周期行为。

## Impact

涉及 `DrawingTool` 注册、左侧工具栏、三锚点几何、renderer、hit-testing、编辑/history/layout、测试、README 和 changeset。

## Non-Goals

- 可编辑 level 设置对话框或公开 DrawingTool 类型 API。
- 改变其它 Fibonacci 工具、行情源、指标或 chart styles。
