# Design

## Context

See proposal.md and the spec delta for behavior. `DrawingState` already tracks the Stay in drawing mode boolean; `LayoutState` does not. Chart restore initializes global drawing preferences separately from individual objects, and Grid workspaces preserve each panel's serialized layout.

## Goals / Non-Goals

**Goals:**

- Save and restore only the boolean preference.
- Default missing values to false and reject malformed values.
- Keep the currently selected tool out of saved layouts.

**Non-Goals:**

- Changing post-commit tool behavior or persisting the active drawing tool.
- Changing layout schema version or public API.

## Decisions

1. **在 `LayoutStateInput` 增加可选的 `stayInDrawingMode`。** 解析出的 `LayoutState` 始终包含 boolean；缺失字段映射为 false，显式非 boolean 值拒绝。与将其放入通用 setting map 相比，独立字段能保持类型约束，也与现有图表开关字段一致。

2. **只捕获该 boolean，不捕获 `tool`。** `captureLayoutState` 读取 `drawingState.stayInDrawingMode`；恢复时与其他全局绘图偏好一起应用该值，但保留布局恢复将工具重置到 Cursor 的既有行为。相比保存整个 DrawingState，这避免恢复未请求的激活工具和选择状态。

3. **复用现有 Grid panel snapshots。** 将字段放在 `LayoutState` 中，Grid workspace 每个 panel 已分别保存/恢复其 layout JSON，不需要改变 workspace schema。

## Risks / Trade-offs

- [Risk] 旧布局不含该字段。→ 解析为 false，维持当前新实例默认行为。
- [Risk] 捕获 boolean 与活动工具可能被误当成同一偏好。→ 明确只保存 boolean，并测试布局加载后工具仍为 Cursor。
- [Trade-off] 当前 true 值会在每个布局中显式保存。→ 这使工具提交后的行为由当前 layout 确定。

## Verification Notes

没有修改 public API 或新增依赖，因此未运行独立 scratch consumer 项目。相关行为将由 LayoutState、TradingChart 和 Grid workspace 测试验证，完整库门禁通过后再同步 specs 和归档。
