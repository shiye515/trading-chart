# Design

## Context

See proposal.md and the spec delta for behavior. `DrawingState` already tracks global `lockAll` and `hideAll` flags alongside each drawing's own locked/hidden fields. `LayoutState` captures drawings and other chart preferences but not these global flags. Layout restore begins with the empty drawing state and applies saved objects.

## Goals / Non-Goals

**Goals:**

- Persist both global flags separately per chart layout.
- Normalize missing fields to false and reject malformed values.
- Restore global flags without changing each object's locked/hidden values.
- Keep toggling the global flags out of per-object Undo/Redo history.

**Non-Goals:**

- Changing the existing Lock all/Hide all interaction or individual object state.
- Persisting active tool, selected object, or changing the layout schema version.

## Decisions

1. **在 `LayoutStateInput` 增加独立的可选 `lockAll` 和 `hideAll` boolean 字段。** 解析出的 `LayoutState` 始终包含两个 boolean；缺失值为 false，显式非 boolean 值拒绝。与把它们放入通用 setting map 相比，独立字段可类型检查并与其他图表开关一致。

2. **从并写回 `DrawingState` 捕获全局标志。** 布局捕获读取 `drawingState.lockAll` 和 `drawingState.hideAll`；恢复事务中设置这两个值并保留 `layout.drawings` 里每个对象自己的 locked/hidden 状态。相比把 global state 展开成对象标志，这避免覆盖对象原本的状态。全局开关不会更改对象集合，因此不新增对象 Undo/Redo 项。

3. **复用现有 Grid workspace panel snapshot。** 每个 panel 的序列化 layout 已独立保存；在 `LayoutState` 中增加两个字段即可获得 per-panel 隔离，无需修改 Grid workspace schema。

## Risks / Trade-offs

- [Risk] 旧布局没有全局字段。→ 解析时为 false，保持新实例默认状态。
- [Trade-off] 既有 chart layout restore 会清空对象 Undo/Redo history。→ 本 change 保留该既有行为；只保证全局开关切换本身不添加 history 项。
- [Risk] 全局 Hide all 与对象自身 hidden 状态可能叠加。→ 两种状态各自保留，加载布局只恢复其保存值，不合并或改写对象字段。
- [Trade-off] 每个新布局都显式写入 false 值。→ 保证加载布局时全局状态完全由该布局决定。

## Verification Notes

没有新增依赖、public API 或外部服务，因此未运行 scratch consumer 项目。通过 LayoutState、TradingChart 和 Grid workspace 测试验证兼容性与隔离；完整库门禁通过后再同步规格和归档。
