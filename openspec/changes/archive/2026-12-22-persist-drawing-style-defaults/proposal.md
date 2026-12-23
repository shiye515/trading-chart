# Proposal

## Why

线工具默认样式已经按工具类型保存在当前图表实例中，但用户切换到其他已保存布局后默认值不会随布局恢复。让每个 chart layout 记录自己的工具默认值，可以保留不同布局的线条偏好。

## What Changes

- 在 chart layout 中保存非空的线工具样式默认映射，并在恢复布局时还原；布局没有该字段时清空当前默认覆盖并回到内置样式。
- 清除某工具默认值后，保存布局会保留该工具没有覆盖的状态。已有绘图对象仍保存自己的样式且不会随默认值改变。
- 布局字段保持可选以兼容旧布局，不更改 schema version。更新 README 并新增 minor changeset；包名保持 `@shiye515/trading-chart`，不修改 public API 或 manifest。

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：将线工具默认样式与 chart layout 保存和恢复。

## Impact

影响 `LayoutState`、serialize/parse、TradingChart capture/restore、布局和默认样式测试、README 与 changeset。

## Non-Goals

- 改变单个已放置对象的样式或历史记录。
- 跨不同 layout 共享默认值；每个 layout 保存自己的值。
- 非线类工具样式默认值。
