# Design: ui-shell

## Context

chart-core 之后，`TradingChart` 是一块独立的画布（两块 canvas、引擎状态放在
ref 里、React 只管生命周期与事件）。demo 的图表则是一套完整的"外壳"：顶栏、
左侧绘图工具栏、带图例的绘图区、底栏，并且有明暗两套配色。本变更把组件扩展
为这套外壳，引擎仍然是命令式的 Canvas 2D。

受影响的现有代码：`TradingChart.tsx`（根元素、尺寸测量、视野复位）、
`defaults.ts`（颜色与布局常量混在一起）、`renderer.ts`（直接读取常量颜色）、
`synthetic.ts`（只生成 1 小时序列）、`model.ts`（只有"自适应全部"的视口函数）。

### demo 实测数据

在 1908×872 的图表视口下，用浏览器读取计算样式并采样像素得到，明 / 暗两套。
这些数值是本变更与后续 `series-styles`、`scales` 的对照基准。

布局：

| 区域 | 实测 |
| --- | --- |
| 顶栏 | 高 38px，横跨全宽；按钮高 38px、文字 14px/400；图标 28×28 |
| 左侧工具栏 | 宽 52px，位于顶栏下方并延伸到底部；按钮 52×38，自 y=48 起每行 38px；组间 13px；右上角圆角 4px |
| 底栏 | 高 39px（含 1px 上边框），与绘图区直接相接；范围标签 `padding: 0 6px`，起点距底栏左缘 8px |
| 绘图区 | 1784×763，四周有 4px 间隙，间隙露出"框色" |
| 图例 | 左起 9px、上起 7px；18×18 圆形标识；标题行 16px，OHLC 与成交量 13px；行距 25px |
| 提示 | 13px，高 24px，圆角 2px，位于按钮下方 3px |
| 下拉菜单 | 与触发控件左缘对齐、顶部间距 2px；圆角 6px、无边框；分组标题行 22px（11px 大写，字距 0.4px，`padding: 0 8px 0 12px`）；周期菜单项行高 32px、文字距左 12px、文字 14px；16 项分 Minutes / Hours / Days 三组 |

配色（明 / 暗）：

| 用途 | light | dark |
| --- | --- | --- |
| 框色（间隙、页面底） | `#ebebeb` | `#2e2e2e` |
| 表面（工具栏、绘图区、底栏） | `#ffffff` | `#0f0f0f` |
| 主文字与图标 | `#0f0f0f` | `#dbdbdb` |
| 悬停底 | `#f2f2f2` | `#2e2e2e` |
| 激活底 | `#ebebeb` | `#3d3d3d` |
| 分隔线 | `#ebebeb` | `#2e2e2e` |
| 菜单底 | `#ffffff` | `#1f1f1f` |
| 菜单阴影 | `rgba(0,0,0,0.2) 0 2px 4px` | `rgba(0,0,0,0.4) 0 2px 4px` |
| 菜单分组标题 | `#808080` | `#808080` |
| 菜单选中项 | `#2e2e2e` 底 + 白字 | `#ffffff` 底 + 黑字 |
| 提示 | `#2e2e2e` 底 + `#f2f2f2` 字 | 同 light |
| 上涨 / 下跌 | `#089981` / `#f23645` | 同 light |
| 成交量 | `#90d5c9` / `#fba8af` | `#195d52` / `#833137` |
| 网格 | `#d5d5d5` | `#3c3c3c` |
| 坐标轴文字 | 粗体 `#0f0f0f`，常规 `#717171` | 粗体 `#b8b8b8`，常规 `#727272` |
| 次要 / 三级文字（light） | `#707070` / `#9c9c9c` | 未测量 |
| 不可用 | 不透明度 0.5 | 同 light |

范围标签与周期的对应（提示文字同时说明了周期）：5y→1 周、1y→1 周、6m→2 小时、
3m→1 小时、1m→30 分钟、5d→5 分钟、1d→1 分钟。默认视野：1h 周期下可见约 672 根。

## Goals / Non-Goals

### Goals

- 外壳在布局、尺寸、配色与交互上对齐上表，明暗主题一键切换。
- 周期菜单、范围标签、默认视野、全屏、工具栏收起可用；其余控件以统一的
  不可用样式占位，后续变更逐个替换。
- 引擎与外壳共享一套主题令牌；外壳不引入新的运行时依赖。

### Non-Goals

- 蜡烛以外的图表样式、价格轴模式、任何对话框、指标、画线、datafeed。
- 自定义主题（覆盖颜色）、时区、交易时段、撤销历史、快照、响应式与触摸。
- 复制 demo 的图标形状、文案与品牌。

## Decisions

### 1. 样式：运行时注入一份样式表，主题以 CSS 变量内联到根元素

组件在提交阶段把一份带 `tc-` 前缀的样式表注入 `document.head`（幂等，按
`id` 去重），主题令牌转换成 `--tc-*` 自定义属性内联在根元素的 `style` 上；
样式表只引用变量，不写死颜色。

备选：

- 随包发布 CSS 文件让使用者自行引入：多一步安装，漏引时外壳错位，与
  "引入组件即可用"的目标相悖。
- CSS-in-JS 库（Emotion、vanilla-extract 等）：新增运行时或构建期依赖，
  包体与 peer 约束变复杂，而这里只需要一份静态样式表。
- React 19 的 `<style href precedence>`：React 18 不去重也不提升，而 peer
  范围包含 React 18。
- 全部使用内联 `style`：悬停底、提示这样的伪元素以及 `:fullscreen` 无法表达。

注入时机选用 `useInsertionEffect`（React 18 起提供）而不是 `useLayoutEffect`。

已验证（临时测试，React 19.3.1 + jsdom 31 + Vitest 5.1.2）：`render()` 返回前
样式表已在 `document.head` 中；两个实例只注入一份；SSR 标记不含 `<style>` 但
带内联自定义属性；SSR 无控制台告警。另在临时目录安装 React 18.3.1 实测：
`useInsertionEffect` 在 SSR 中无告警，`useLayoutEffect` 会告警。

未验证：真实浏览器中悬停、提示延迟、全屏的观感（jsdom 不计算布局），以及
React 18 下的客户端渲染行为（本仓库只安装了 React 19）。这些在 apply 阶段
通过 playground 与对应任务实测。

### 2. 主题令牌只有一个来源

`theme.ts` 导出 `ChartTheme`（画布绘制用的颜色与字体）以及 `lightTheme`、
`darkTheme`；`themeVariables(theme)` 把同一份令牌转成 `--tc-*` 变量。画布直接
读 TypeScript 对象，外壳读变量。`defaults.ts` 只保留布局常量。

备选：只定义 CSS 变量，画布用 `getComputedStyle` 读取——每次重绘都要读样式，
SSR 与单元测试环境里不可用。

暗色主题中未测量的取值（次要文字、三级文字）按与 light 相近的对比度估计，
在代码注释中标明"估计"，apply 阶段对照截图校正。

### 3. 组件结构与状态划分

```
TradingChart.tsx     布局编排、React 状态、引擎（视口、十字光标、绘制循环）
ui/ToolbarButton.tsx 统一按钮：图标、文字、悬停提示、不可用态、激活态
ui/TopToolbar.tsx    顶栏（纯展示，通过回调通信）
ui/LeftToolbar.tsx   左侧工具栏骨架与收起按钮
ui/BottomToolbar.tsx 范围标签、不可用的右侧切换
ui/Legend.tsx        图例；数值节点由引擎命令式更新
ui/Menu.tsx          菜单原语：门户、定位、键盘、ARIA
ui/IntervalMenu.tsx  周期触发控件 + 周期菜单（顶栏与图例共用）
useFullscreen.ts     全屏状态与切换
icons.tsx            自绘图标
theme.ts styles.ts intervals.ts format.ts
```

状态划分：低频 UI 状态（主题、周期、打开的菜单、全屏、工具栏可见、高亮的范围
标签）用 React state；高频引擎状态（视口、十字光标所指 K 线）继续留在 ref；
图例的数值在绘制循环里直接写 DOM（`textContent` 与颜色），不经过 React 渲染。

备选：图例数值放进 React state——每次指针移动都会重渲染整个外壳。

### 4. 菜单：门户到 body + fixed 定位

菜单用 `createPortal` 渲染到 `document.body`，`position: fixed`，位置按触发
控件的矩形计算：下方 2px、左缘对齐；下方空间不足时翻到上方；超出视口时水平
内收。打开时聚焦当前选中项（没有则聚焦首个可用项）；↑/↓ 循环、Home/End、
Enter/空格选中、Escape 关闭并归还焦点；点击外部、选中、窗口尺寸变化时关闭。
ARIA：`menu` 容器、分组用带名称的 `group`、选项 `menuitem`；周期这类单选菜单
的选项用 `menuitemradio` + `aria-checked`。

备选：在根元素内绝对定位——图表常被 `overflow: hidden` 的容器包裹，向下展开
的菜单会被裁切。

依据：探针测试确认 `role="menuitem"` 上的 `aria-checked` 不是合法的 ARIA 组合
（Testing Library 直接报错），`menuitemradio` 可用；门户渲染在用户点击后出现在
`document.body` 中（React 19 + jsdom，已验证）。

### 5. 悬停提示：纯 CSS

按钮带 `data-tooltip`，提示由伪元素绘制：悬停或键盘聚焦 300ms 后出现，离开
立即消失；顶栏的提示出现在下方，底栏在上方，左侧工具栏在右侧。

备选：原生 `title`——样式与延迟由浏览器决定，和外壳风格脱节；JS 提示组件——
要重复菜单的定位与门户逻辑。

未验证：延迟与定位在真实浏览器中的观感。

### 6. 周期模型

`Interval` 是 16 个字面量的联合：`'1m' | '3m' | '5m' | '15m' | '30m' | '45m' |
'1h' | '2h' | '3h' | '4h' | '1D' | '1W' | '1M' | '3M' | '6M' | '12M'`，id 即
按钮上的短标签。菜单分组、完整标签、范围标签映射表都是 `intervals.ts` 里的
常量。月及以上的周期按日历月步进（UTC），其余按固定毫秒数。

备选：沿用 TradingView datafeed 的 resolution 字符串（`'1'`、`'60'`、`'1D'`）——
可读性差，而且把 UI 与第 3 阶段的数据层耦合；届时在 datafeed 层做映射。

### 7. 默认视野与周期切换

默认视野由 `fitLastBars(650, bounds)` 生成：可见 650 根，右侧保留空白。
周期切换时用 `visibleTimeRange` 取出切换前的时间窗口，再用
`viewportForTimeRange`（按时间二分定位）在新序列上还原；新序列覆盖不足时退回
默认视野。范围标签走同一条路径，只是时间窗口取"最后一根 K 线之前的一段
时长"。

备选：按 K 线序号保持（例如始终显示最后 650 根）——周期一变，时间窗口就跳。

650 来自实测：demo 在 1920 宽、1h 周期下默认可见约 672 根。

### 8. 内置数据按周期生成

`createSyntheticBars(interval)`：结束时间固定；历史长度取 6000 根与 20 年中
较短者；随机种子由周期 id 派生（不同周期的走势不同）；单根波动率按
√(周期时长 / 1 小时) 缩放。仍是 24 小时连续的合成序列。

备选：以 1 分钟序列为基础聚合——那是第 3 阶段分辨率系统的一部分，不提前做。

### 9. 不可用控件用 `aria-disabled` 而不是原生 `disabled`

不可用按钮保留在 DOM 中：`aria-disabled="true"`、`tabIndex={-1}`、忽略点击、
不透明度 0.5，悬停提示说明"暂不可用"。这样既保留提示，后续变更也能逐个
"点亮"而不必改动结构。

周期类控件（周期按钮、图例周期、范围标签）的可用性另有一条规则：仅当图表
自管数据（未传 `data`）或使用者受控周期（同时传 `interval` 与
`onIntervalChange`）时可用，否则周期标签会与数据不符。

### 10. 图标自绘

`icons.tsx` 提供一组 28×28、`stroke="currentColor"` 的线条图标，只表达功能
语义（蜡烛、指标、全屏等），不临摹 demo 的图标形状。

备选：引入 lucide-react——新增运行时依赖，且缺少蜡烛、斐波那契这类专用图标。

### 11. 全屏

在根元素上调用 `requestFullscreen()` / `exitFullscreen()`，监听
`fullscreenchange` 同步按钮状态；`document.fullscreenEnabled` 不为 `true` 时
按钮不可用。样式表显式写 `.tc-chart:fullscreen` 的尺寸与背景，不依赖浏览器
默认样式。

依据：探针测试确认 jsdom 没有 Fullscreen API（`document.fullscreenEnabled` 与
`requestFullscreen` 均为 `undefined`），所以单元测试用 mock，真实表现要在
playground 验证（未验证）。

### 12. 测试策略

引擎测试沿用记录型假 canvas；外壳组件用 Testing Library，门户内容通过
`screen` 查询；全屏用 `Object.defineProperty` mock；图例跟随十字光标的测试
借助 rAF 刷新。真实观感在 playground 以 1920×884 视口截图与 demo 截图对照，
明暗各一轮。

## Risks / Trade-offs

- **绘图区尺寸来源变了**：以前测根元素，现在测绘图区。`ResizeObserver` 的目标
  改为绘图区元素，收起工具栏、进入全屏都会触发重布局。
- **默认视野不再显示全部数据**：依赖"一眼看全"的使用者需要缩小视图。缓解：
  changeset 中写明；双击回到默认视野。
- **大量控件不可用**：观感接近 demo 但多数按钮点不动。缓解：提示说明所属
  阶段；`series-styles` 与 `scales` 紧接着提案。
- **月以上周期的内置数据很少**（`12M` 只有 20 根），图表显得稀疏。可接受，
  真实聚合在第 3 阶段。
- **样式表运行时注入**：SSR 首屏在 hydration 之前没有样式。可接受（画布本身
  也需要客户端脚本）。
- **自绘图标与 demo 不同**：净室约束下的必然结果，布局与语义保持一致。

## Migration Plan

- 行为修正（minor 内）：默认视野从"自适应全部数据"变为"末尾 650 根"；根元素
  的 `role` 由 `img` 变为 `group`，`img` 移到绘图区。两者写进 changeset。
- 新增的 props 全部可选且有默认值，现有用法 `<TradingChart />` 与
  `<TradingChart data={bars} />` 不需要改动。
- 新增导出类型 `Interval`；发布清单不变。

## Open Questions

- 无阻塞项。暗色主题的少量估计取值在 apply 阶段对照截图校正。
