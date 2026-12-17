# Proposal

## Why

图表已有单指 Pointer Events 和基本窄屏滚动，但触屏体验仍缺少多指缩放、长按跟踪、移动端导航控件和紧凑图例。补齐这些能力，让手机和平板用户可以直接完成浏览行情、读数和移动绘图。

## What Changes

- 增加触屏单指平移、双指 pinch、长按 crosshair/坐标轴菜单，以及双击现有绘图后的竖向移动。
- 移动端图例默认显示主要价格与涨跌，跟踪时展示 OHLC、成交量和指标值；触碰时间轴时提供缩放/左右移动控件。
- 完善窄屏布局、工具栏滚动/收起和图表外页面滚动行为；桌面鼠标交互保持现状。
- Package：`@shiye515/trading-chart`；不新增公开 API、manifest 字段或依赖；新增 minor changeset。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `components/trading-chart`：规范移动端布局、触控手势、图例和时间轴导航。

## Impact

影响图表指针与绘图状态、价格/时间轴手势、图例显示、移动导航控件、响应式 CSS、测试、Playground、README 和 `.changeset/`。

## Non-Goals

不开发原生 iOS/Android wrapper，不增加可配置的公开 featureset API，不改变行情源或新增绘图类型，也不引入外部服务。
