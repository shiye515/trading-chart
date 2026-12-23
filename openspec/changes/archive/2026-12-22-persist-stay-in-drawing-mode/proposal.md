# Proposal

## Why

**Stay in drawing mode** 决定绘图提交后工具是否继续保持激活。当前 chart layout 会恢复绘图对象及其他偏好，但不会恢复该选项，用户每次加载布局后都需要重新设置。

## What Changes

- 将 Stay in drawing mode 的布尔偏好随 chart layout 保存，并在加载时恢复。
- 旧布局缺少该字段时视为关闭；不保存当前激活工具，也不改变现有绘图/history 行为。
- 更新 README 并新增 minor changeset。包名仍为 `@shiye515/trading-chart`；不修改 public API 或 package manifest。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：将 Stay in drawing mode 偏好随 chart layout 保存和恢复。

## Impact

影响 `LayoutState`、TradingChart 布局捕获/恢复、布局和 Grid 测试、README 与 Changesets 文件。不涉及依赖或 public API 变化。

## Non-Goals

- 持久化当前选中的绘图工具。
- 改变绘图提交后该偏好对工具选择的现有影响。
