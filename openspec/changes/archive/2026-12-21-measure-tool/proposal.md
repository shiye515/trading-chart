# Proposal

## Why

左侧 Measure 按钮仍不可用，用户无法快速量出图表上两点之间的价格和时间跨度。启用一个轻量的两点测量尺，可以补齐常见行情分析操作，同时复用现有图表坐标和指针交互。

## What Changes

- 启用左侧独立 Measure 工具；在价格绘图区拖动两点，显示半透明范围和读数。
- 读数显示有符号价格差、起点为正时的百分比变化、经过的 K 线数和 UTC 时间跨度；行情元数据提供最小价格变动时同时显示 tick 数。
- 测量锚点使用 UTC 时间和原始价格，缩放或容器重绘后仍定位于原行情位置。新拖动替换当前测量；Escape 或切换工具清除测量并恢复光标。
- 测量为临时交互，不进入绘图对象、撤销历史或布局。支持指针和触摸拖动；双指缩放取消进行中的测量。
- 不新增公开 API、依赖或 manifest 字段；为用户可见功能新增 minor changeset。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `components/trading-chart`：启用 Measure 工具并定义测量交互、读数、取消和临时状态规则。

## Impact

影响 `LeftToolbar`、绘图工具状态、指针手势、Canvas 交互图层、相关测试和 README。测量只存在于当前图表实例中，不写入布局或绘图历史。

## Non-Goals

- 不实现 Prediction and measurement tools 工具组中的日期范围、价格范围、仓位或预测绘图。
- 不支持测量样式设置、跨窗格测量或保存测量对象。
