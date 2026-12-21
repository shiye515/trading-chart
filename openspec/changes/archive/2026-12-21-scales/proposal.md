# Proposal

## Why

13 种图表样式已有各自的定标依据，但用户只能使用右侧线性自动轴。需要让用户比较相对涨跌、观察跨数量级行情，并能独立调整纵向视野。

## What Changes

- 提供常规、百分比、对数、指数化到 100 四种模式，统一刻度、最新价和光标读数。
- 启用底栏 `%`、`log`、`auto`，通过价格轴菜单切换模式、自动缩放、倒置与轴侧。
- 轴上纵拖调整跨度，双击恢复自动适配，保留时间窗口。

## Non-Goals

不含多轴、比例锁定、标签或线条设置、全局快捷键、持久化和新增受控属性。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `components/trading-chart` 调整价格轴、绘图区手势和禁用控件约定，补充模式、纵向视野与菜单联动。

## Impact

`@shiye515/trading-chart` 的画布布局、定标、事件分派和外壳行为改变。发布清单、公开 TypeScript API 和依赖不变，实施时添加 changeset。
