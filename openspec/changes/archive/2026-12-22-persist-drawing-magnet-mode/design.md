# Design

## Context

行为目标见 proposal.md 和 spec delta。`DrawingState` 已保存 Off/Weak/Strong，`LayoutState` 也保存图表可见性设置和每种线工具的样式默认值。布局解析支持可选字段，因此旧 chart layout 可以继续使用现有 schema version。

## Goals / Non-Goals

**Goals:**

- 保存每个 chart layout 当前的 Magnet mode。
- 加载布局时精确恢复该模式；布局缺少字段时使用 Off。
- 不把模式变化写入绘图对象 history，并保持 Grid workspace 各 panel 的布局隔离。

**Non-Goals:**

- 改变三种 Magnet 吸附行为或工具栏菜单。
- 在 chart layout 之外保存 Magnet mode，或修改 layout schema version。

## Decisions

1. **在 `LayoutStateInput` 增加可选的 `magnetMode` 字段。** 使用已有的 `DrawingMagnetMode` union；解析时将缺失值规范为 `off`。输入字段保持可选，兼容既有调用方和旧布局。新序列化内容总是写入当前模式，包括 Off。

2. **与布局一起捕获并原子恢复当前模式。** `captureLayoutState` 读取 `drawingState.magnetMode`；layout restore commit 用 `layout.magnetMode` 替换当前模式。这样切换布局行为可预测，不同布局不会互相泄漏模式。

3. **不把 Magnet mode 写入绘图 history。** 它是图表级输入偏好，不是对象属性。保存或加载布局会切换当前偏好，但不新增 Undo/Redo 绘图历史项。

4. **复用现有 Grid workspace panel snapshot。** 每个 panel 已独立序列化并恢复自己的 layout 字符串；将 Magnet mode 放入 `LayoutState` 即可保留 panel 独立性，无需更改 Grid workspace 结构。

## Risks / Trade-offs

- [Risk] 既有 `LayoutStateInput` 字面量可能没有新字段。→ 输入保持可选，缺失时解析为 Off。
- [Risk] 布局恢复可能与待处理的绘图操作竞争。→ 在同一个 restore 事务内应用模式和其他布局设置，并在允许新的绘图操作前完成恢复。
- [Trade-off] 即使当前不吸附，新布局也会写入 Off。→ 这样模式明确，布局恢复行为稳定。

## Migration Plan

先为 layout 增加可选字段并实现默认值和校验，再在捕获时保存 `drawingState.magnetMode`，并在恢复事务中写回。测试不同布局的模式差异、旧 payload 默认值及 Grid panel 隔离。更新 README 和 minor changeset；运行 package/full checks、同步并验证 specs，再归档后开始下一个 change。本 change 不修改 public API 或依赖，因此不运行独立消费者项目；行为通过现有 LayoutState、chart 和 Grid 测试验证。
