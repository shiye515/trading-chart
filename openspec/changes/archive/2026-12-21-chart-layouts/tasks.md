# Tasks

## 1. Public layout storage contract

- [x] 1.1 新建 `src/components/TradingChart/layouts.ts`：定义 `ChartLayoutSummary`、`ChartLayoutRecord`、`LayoutStorage`；在 `TradingChartProps` 添加 `layoutStorage?: LayoutStorage | null`，从组件根与包根导出这些类型。用 `src/index.test.ts` 检查类型和运行时导出不变，运行 `pnpm typecheck && pnpm lint && pnpm test src/index.test.ts`。
- [x] 1.2 在 `tests/package/layout-types.test.ts` 临时生成 `.mts`/`.cts` 包消费者，验证 ESM/CJS 两种声明入口；更新 `tests/package/index.test.ts` 检查新增类型不产生运行时导出，运行 `pnpm build && pnpm test:package && pnpm lint:package`。

## 2. 存储和布局序列化

- [x] 2.1 在 `layouts.ts` 实现版本化 `localStorage` 默认适配器和异步 `list/get/save/delete`，捕获不可用存储与 quota 错误；用 `layouts.test.ts` 覆盖 CRUD、损坏记录、localStorage 拒绝及 `null` 禁用，运行 `pnpm test layouts.test.ts`。
- [x] 2.2 新建 `src/components/TradingChart/layoutState.ts` 捕获并校验图表布局 payload，包含 symbol、interval、style/theme、price scale、timezone/session、状态行、indicators 和 drawings，排除 `Bar[]`、Datafeed 函数、当前视野与瞬时交互；用 `layoutState.test.ts` 验证序列化往返、version 和损坏数据回退，运行 `pnpm test layoutState.test.ts`。

## 3. 图表状态恢复

- [x] 3.1 在 `TradingChart.tsx` 捕获当前布局并按存储记录保存；验证受控/非受控 props、绘图、指标和显示设置的 payload，运行 `pnpm test TradingChart.test.tsx`。
- [x] 3.2 在 `TradingChart.tsx`/`useDatafeed.ts` 实现加载事务：先解码并解析布局 symbol，把已解析 `SymbolInfo` 与配置传给下一 feed session；Datafeed 失败、损坏记录和过期加载不得部分覆盖当前图表。受控 interval/style/indicators 仅通知现有回调；用 `TradingChart.test.tsx` 覆盖状态恢复与失败竞态，运行 `pnpm test TradingChart.test.tsx`。

## 4. 保存与布局管理 UI

- [x] 4.1 新建 `ui/SaveLayoutDialog.tsx` 与 `ui/SaveLayoutDialog.test.tsx`：可命名保存、覆盖当前布局、另存为、取消和空名称校验；复用 `Dialog` 并提供纯文本错误提示，运行 `pnpm test SaveLayoutDialog.test.tsx`。
- [x] 4.2 新建 `ui/ChartLayoutsDialog.tsx` 与 `ui/ChartLayoutsDialog.test.tsx`：加载、删除、空列表、异步加载、失败提示；更新 `TopToolbar.tsx`、`TradingChart.tsx` 与 `styles.ts` 接通按钮和存储可用状态，运行 `pnpm test ChartLayoutsDialog.test.tsx TopToolbar.test.tsx TradingChart.test.tsx`。

## 5. Playground 与文档

- [x] 5.1 在 `playground/main.tsx` 手动验证默认 localStorage 的保存、刷新后手动加载、另存为和删除；在 Custom memory adapter 模式验证保存、加载和删除。记录视口与结果；损坏 payload 和 quota 错误由 `layouts.test.ts` 与 `ChartLayoutsDialog.test.tsx` 自动覆盖。

  - 用户确认 Browser localStorage 可在刷新后手动加载布局，保存、另存为和删除正常；Custom memory adapter 的保存/加载/删除正常，刷新后清空符合内存存储语义。README 与 Playground 已明确标注。
  - 本轮在 1920×884 视口手动保存 `Layout QA`、刷新、手动加载并确认恢复暗色 Area 样式和最新 650 根 K 线；另存为后删除两个 QA 记录，未删除已有布局。Custom memory adapter 的 CRUD 也通过。
- [x] 5.2 在 `README.md` 说明默认本地存储、适配器接口、布局内容/不保存视野及受控属性行为；新增 `.changeset/chart-layouts.md` minor changeset，运行 `pnpm format:check`。

## 6. 集成验证

- [x] 6.1 在 `openspec/changes/chart-layouts/tasks.md` 记录浏览器视口、截图和 fixture 行为；运行 `pnpm check`、`openspec validate chart-layouts --strict` 与 `openspec validate --specs`。

  - 自动检查已通过：`pnpm check`（552 个 unit tests、10 个 package tests），`openspec validate chart-layouts --strict` 与 `openspec validate --specs`（3 个主规范通过）。
  - 1920×884 页面 root 同尺寸且无溢出。Browser localStorage fixture 在刷新后手动加载恢复 dark/Area 布局；Custom memory adapter 在当前页面完成 CRUD，刷新会清空。截图：`chart-layouts-1920x884.png`、`chart-layouts-1920x884-dark-area.png`、`chart-layouts-1920x884-manager.png`、`chart-layouts-1920x884-restored.png`、`chart-layouts-custom-memory-manager.png`。
