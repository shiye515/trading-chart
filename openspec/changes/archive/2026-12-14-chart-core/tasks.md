# Tasks

## 1. 引擎纯函数（模型 / 映射 / 刻度）

- [x] 1.1 新建 `src/components/TradingChart/model.ts`：`Bar` 类型、视口状态
  （每根宽度 + 右偏移）、平移/滚轮锚点缩放/双击复位的纯函数与数据范围钳制；
  单测覆盖钳制边界、锚点缩放、复位（`pnpm test -- model`）
- [x] 1.2 新建 `src/components/TradingChart/scale.ts`：时间→x 与价格→y 的
  映射纯函数（含留白）；单测断言首尾 K 线与价格范围的坐标（`pnpm test -- scale`）
- [x] 1.3 新建 `src/components/TradingChart/ticks.ts`：价格刻度步长选择
  （{1,2,2.5,5}×10ⁿ）与时间刻度选择（日内时分/跨日日期/跨月月份加粗）纯函数；
  单测覆盖 0-100 范围步长、三种时间格式分支（`pnpm test -- ticks`）

## 2. 内置合成数据

- [x] 2.1 新建 `src/components/TradingChart/synthetic.ts`：mulberry32 固定
  种子随机游走，生成 4400 根小时级蜡烛（`SYNTHETIC_BAR_COUNT`）；单测断言
  确定性（两次生成一致）、
  时间严格升序唯一、`high ≥ max(open,close)` 与 `low ≤ min(open,close)`
  （`pnpm test -- synthetic`）

## 3. 渲染器

- [x] 3.1 新建 `src/components/TradingChart/defaults.ts`：默认调色板与布局
  常量（涨/跌色、背景、文字、网格、成交量透明度、最新价标签色）；确认被
  渲染器引用（`pnpm typecheck`）
- [x] 3.2 新建 `src/components/TradingChart/renderer.ts`：主层绘制——蜡烛
  实体/影线按涨跌着色、成交量半透明叠加、网格、价格轴（主刻度加粗 + 最新价
  高亮标签与虚线）、时间轴；只绘制可见范围；用记录型假 2D context 断言
  绘制指令的顺序、颜色与裁剪范围（`pnpm test -- renderer`）
- [x] 3.3 在 `renderer.ts` 中新增覆盖层绘制：十字光标两线 + 价格轴/时间轴
  跟随标签；假 context 单测断言指针事件后覆盖层指令出现、离开后清空
  （`pnpm test -- renderer`）

## 4. React 组件与导出

- [x] 4.1 新建 `src/components/TradingChart/TradingChart.tsx`：挂载双 canvas
  （rAF 合帧、DPR 缩放）、`ResizeObserver` 自适应、Pointer 事件（悬停十字
  光标、拖拽平移、滚轮缩放、双击复位）、props→引擎同步、`role="img"` 与
  `aria-label`；单测覆盖根元素类名合并、无障碍标注、`data` 三根 K 线渲染、
  无 `data` 时使用合成数据、SSR `renderToString` 安全（`pnpm test -- TradingChart`）
- [x] 4.2 新建 `src/components/TradingChart/index.ts` barrel，并在
  `src/index.ts` 增加 `TradingChart` 与 `TradingChartProps` 导出；单测断言
  包导出面包含两者（`pnpm test -- index`）

## 5. Playground

- [x] 5.1 新建 `playground/index.html`、`playground/main.tsx` 与
  `vite.playground.config.ts`（root 指向 `playground/`，直接引 `src/`），
  `package.json` 增加 `playground` 脚本；验证 `pnpm playground` 启动后页面
  渲染出合成蜡烛图，十字光标/拖拽/滚轮/双击可用（人工对照 demo 主图区，
  记录截图到任务备注）

## 6. 打包、文档与质量门

- [x] 6.1 新增 `.changeset/chart-core.md`（`TradingChart`: minor，描述新增
  公开组件）；验证文件格式与既有 changeset 一致（`cat` 对照）
- [x] 6.2 更新 `README.md`（英文）：Usage 增加 `TradingChart` 示例段落；
  验证 `pnpm format:check` 通过
- [x] 6.3 运行 `pnpm check`，全门通过（lint / format / typecheck / coverage
  / build / test:package / lint:package），确认新导出进入 `dist/` 与声明文件
