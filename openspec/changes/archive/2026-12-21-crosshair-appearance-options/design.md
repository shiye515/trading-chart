# Design

## Context

当前 crosshair renderer 从 `theme.crosshairColor` 读取颜色，并对本地和同步 guide 固定使用 `[4, 4]` 虚线。`TradingChartProps` 已包含 display-only props，可沿用现有渲染输入路径，不改变 chart state 或 data。

## Goals / Non-Goals

**Goals:**

- 允许使用者设置十字光标 stroke color 和 solid/dashed/dotted 线型。
- 保留当前主题色和虚线作为默认值。
- 本地横/竖线与同步竖线使用同一映射。

**Non-Goals:**

- 增加 Settings UI 或将外观属性写入 layout。
- 改变十字光标吸附、标签、线宽、磁吸、viewport 或 callback payload。

## Decisions

1. **使用两个可选属性。** 增加 `crosshairColor?: string` 与 inline union `crosshairLineStyle?: 'solid' | 'dashed' | 'dotted'`。不额外导出 style type alias，因为使用者可从 prop 直接获得 union 类型。

2. **保持当前默认外观。** 未提供 color 时使用当前主题的 `crosshairColor`；未提供或运行时线型值无效时使用 dashed。这样不会改变现有 chart 外观，也不需要新建主题 token。

3. **集中定义 Canvas dash 映射。** solid 对应 `[]`，dashed 对应 `[4, 4]`，dotted 对应 `[1, 3]`。本地和同步 crosshair renderer 共用 resolver，避免两种 guide 的渲染分叉。

4. **属性只影响显示。** prop 更新只重绘 guide，不改变轴标签、crosshair 坐标、可见范围、data 请求或 callback 数值。

5. **沿用现有包导出。** `TradingChartProps` 已由两个入口导出；增加 ESM/CommonJS package fixture 和 minor changeset，不增加 barrel export。

## Risks / Trade-offs

- [Risk] Canvas 可能不接受无效 CSS color 字符串。→ 文档说明该属性使用 CSS color；未提供时继续使用主题色。
- [Trade-off] 外观由宿主通过 props 配置，图表内部没有对应设置控件。→ 保持 UI 不变，仅开放 React prop。

## Migration Plan

规范两个 prop，传入本地和同步 crosshair renderer；测试默认、自定义、无效线型和同步 guide；更新包类型 fixture 与 README，增加 minor changeset，然后运行 `pnpm check` 与严格 OpenSpec validation。未运行 scratch consumer project。
