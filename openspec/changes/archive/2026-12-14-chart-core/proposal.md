# Proposal

## Why

仓库目前只有一个 Hello 占位组件。要达成"本地净室复刻 TradingView Advanced
Charts demo"的总目标，第一步是让图表本身存在：一个能渲染蜡烛图、可平移缩放、
带价格/时间坐标轴与十字光标的图表内核。后续的 UI 外壳、指标、画线等全部建立
在这个内核之上（见 `openspec/config.yaml` 的路线图，本期是第 1 阶段）。

## What Changes

- 新增公开组件 `TradingChart`（ESM/CJS 同名导出，附 props 类型声明）：
  - Canvas 2D 渲染：蜡烛序列 + 成交量柱叠加（透明色、按涨跌着色）、价格轴与
    时间轴（自适应刻度、整值加粗）、十字光标及其轴上价格/时间标签、最新价
    标签与最新价虚线。
  - 交互：拖拽平移、滚轮缩放、双击复位自适应；指针悬停显示十字光标。
  - 数据：默认使用内置合成行情数据（纯本地随机生成，无网络请求）；同时支持
    以 props 传入历史 K 线数组的极简数据方式。实时推送接口留待第 3 阶段，
    本期不设占位。
- 新增 `playground/` 开发专用页面（不进发布产物）：本地对照 demo 主图区。
- 新增 changeset（minor）：发布产物新增公开组件。

## Capabilities

### New Capabilities

- `components/trading-chart`：图表内核组件的可观察行为——渲染内容、坐标轴、
  十字光标、平移/缩放交互、内置演示数据、容器尺寸自适应。

### Modified Capabilities

（无。`packaging/npm-package` 的既有要求不受影响：新导出仍满足"双入口同名
导出"等既有条款，无需改写。）

## Impact

- `src/components/TradingChart/`（新增）、`src/index.ts`（新增导出）、
  `playground/`（新增，仅本地开发使用）。
- 无新增运行时依赖（使用原生 Canvas 2D）；React 维持 peer dependency。
- 公开 API 新增 `TradingChart` 与其 props 类型，需附带 changeset（minor）。

## Non-Goals

- 不做顶栏、图例、左右工具栏、底栏等 UI 外壳（路线图第 2 阶段）。
- 不做公开 datafeed 接口与分辨率聚合（第 3 阶段）；本期内置合成数据仅用于
  演示与测试。
- 不做指标、画线工具、对话框、暗色主题切换、多窗格、会话/时段、标记。
- 不依赖、引用或复刻 TradingView 的代码、图标、图片、文案与品牌（净室约束）。
