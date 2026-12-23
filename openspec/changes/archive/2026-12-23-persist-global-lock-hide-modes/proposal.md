# Proposal

## Why

绘图工具栏的 Lock all 和 Hide all 是图表级全局开关。chart layout 当前会恢复各绘图对象的 lock/hidden 状态，但不会恢复这两个全局开关；切换布局后全局编辑和可见性状态可能与保存时不同。

## What Changes

- 将 Lock all 和 Hide all 各自随 chart layout 保存，并在加载时恢复。
- 旧布局缺少对应字段时使用 false；对象本身的 lock/hidden 状态仍独立保存。
- 更新 README 并新增 minor changeset。包名保持 `@shiye515/trading-chart`，不修改 public API 或 package manifest。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：将全局 Lock all 和 Hide all 开关纳入 chart layout。

## Impact

影响 `LayoutState`、TradingChart 布局捕获/恢复、布局及 Grid 测试、README 和 changeset。不新增依赖或 public API。

## Non-Goals

- 保存当前选中的绘图工具或改动各绘图对象自己的状态。
- 改变清除绘图、Undo/Redo 或 Lock all/Hide all 的当前交互。
