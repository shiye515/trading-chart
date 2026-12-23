# Proposal

## Why

Magnet mode 已支持 Off、Weak、Strong 三档，但切换 chart layout 后只恢复绘图对象，不恢复当前吸附模式；每次恢复布局都要重新选择。

## What Changes

- 将当前 Magnet mode 写入 chart layout，并在布局恢复时还原；不同 layout 各自保存其模式。
- 旧布局缺少该字段时使用 Off；新建图表仍默认 Off。布局字段可选，不改变 schema version。
- 更新 README 并新增 minor changeset。包名保持 `@shiye515/trading-chart`，不修改 public API 或 package manifest。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：将 Magnet mode 纳入 chart layout 保存和恢复。

## Impact

影响 `LayoutState`、TradingChart 布局捕获/恢复、布局测试、README 和 changeset。不会改变绘图对象、锚点或其历史记录。

## Non-Goals

- 在不同 layout 之间共享 Magnet mode。
- 保存时间轴、工具选择或其他未列明的临时交互状态。
