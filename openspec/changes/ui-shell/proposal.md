# Proposal

## Why

chart-core 交付了图表内核，但页面上只有一块画布，与 demo 的外壳（顶栏、图例、
左侧工具栏、底栏、明暗主题）差距明显，默认视野也是"全部数据塞进屏幕"。本变更
补齐外壳并修正默认视野，让 playground 在观感与操作上接近 demo，同时为后续的
图表样式、坐标轴模式、对话框、指标与画线提供统一的挂载点。

## What Changes

- `TradingChart`（包 `@shiye515/trading-chart`，公开 API 新增可选 props，minor）
  变为完整外壳：顶栏、左侧工具栏骨架、带图例的绘图区、底栏。
- 新增主题：`theme`（`light` / `dark`），画布与外壳共用同一套设计令牌。
- 新增公开属性：`symbol`、`symbolDescription`、`exchange`、`defaultInterval`、
  受控的 `interval` + `onIntervalChange`；新增导出类型 `Interval`。发布清单不变。
- 周期菜单（16 个周期）与范围标签（7 个）可用：内置合成数据按周期生成，切换
  周期保持可见时间范围；默认视野改为数据末尾约 650 根。
- 全屏按钮与左侧工具栏收起按钮可用；其余控件（图表样式、指标、绘图、保存、
  设置、百分比/对数/自动缩放等）先以不可用状态呈现，由后续变更逐个启用。
- playground 增加明暗主题切换；新增 changeset（minor）。

## Capabilities

### New Capabilities

（无）

### Modified Capabilities

- `components/trading-chart`：修改根元素与布局、无障碍语义、数据来源（按周期的
  内置数据与周期类控件的可用规则）、默认视野与双击复位、尺寸自适应；新增主题
  切换、顶栏、下拉菜单、周期菜单、图例、左侧工具栏骨架、底栏、全屏，以及
  "后续阶段才可用的控件"的统一呈现规则。

## Impact

- `src/components/TradingChart/`（重构为外壳 + `ui/` 子目录）、`src/index.ts`
  （导出 `Interval` 类型）、`playground/`、`README.md`、`.changeset/`。
- 无新增依赖，React 维持 peer dependency。样式在运行时注入，不产生需要使用者
  额外引入的 CSS 文件。

## Non-Goals

- 不实现蜡烛以外的图表样式（后续变更 `series-styles`），不做价格轴模式与
  百分比/对数/自动缩放（后续变更 `scales`）。
- 不做任何对话框（指标选择、品种搜索、设置、对象树、跳转日期）、指标与画线
  （路线图第 4–6 阶段）。
- 不做 datafeed 接口、真实品种与 K 线聚合（第 3 阶段）；内置数据仍是合成的
  24 小时连续序列。
- 不做时区切换、交易时段、撤销历史、快照、布局保存、窄屏响应式与触摸交互
  （第 7 阶段及以后）。
- 不提供自定义主题（覆盖颜色）的能力；不复制 TradingView 的图标、文案与品牌。
