# Tasks

## 1. Public Datafeed contract

- [x] 1.1 在 `src/components/TradingChart/datafeed.ts` 添加可选标记支持标志、`MarkRequest`、`ChartMark`、`TimescaleMark` 与 Datafeed 方法；从 `src/components/TradingChart/index.ts` 和 `src/index.ts` 导出。用 `src/index.test.ts` 验证类型/入口可用，运行 `pnpm typecheck && pnpm lint`。
- [x] 1.2 在 `tests/package/mark-types.test.ts` 临时生成 `.mts`/`.cts` 包根消费者样例并执行 Node16 `tsc`，验证 `MarkRequest`、`ChartMark`、`TimescaleMark` 通过 ESM/CJS 声明入口解析；更新 `tests/package/index.test.ts` 确认类型不产生 runtime export，运行 `pnpm build && pnpm test:package && pnpm lint:package`。

## 2. 标记请求生命周期

- [x] 2.1 在 `src/components/TradingChart/useDatafeed.ts` 的 snapshot 暴露唯一 `onReady()` 配置，并在 `useMarks.ts` 按配置 flags 请求可见 UTC 范围；用 `useMarks.test.tsx` 覆盖半开范围、失败回退、旧 symbol 请求竞态与不重复调用 `onReady()`，运行 `pnpm test useMarks.test.tsx`。
- [x] 2.2 在 `useMarks.test.tsx` 验证视野变化后重取、主题/样式/价格模式/时区变化不重取，且静态数据和未 opt-in feed 不调用标记方法；运行 `pnpm test useMarks.test.tsx`。

## 3. 标记呈现与时间轴布局

- [x] 3.1 在 `src/components/TradingChart/renderer.ts` 和 `ui/MarkOverlay.tsx` 绘制 bar-open 匹配的圆形标记及时间轴几何标记，限定每 bar 10 个、无匹配时间不绘制且不改变价格范围。添加 `MarkOverlay.test.tsx` 验证可见裁剪、排序、堆叠和刻度行布局，运行 `pnpm test MarkOverlay.test.tsx renderer.test.ts`。
- [x] 3.2 更新 `src/components/TradingChart/defaults.ts`、`renderer.ts` 与 `TradingChart.tsx`，只在有时间轴标记时保留独立标记带；测试无标记布局与现有 28px 时间轴不变、标记移除后释放空间，运行 `pnpm test renderer.test.ts TradingChart.test.tsx`。

## 4. 标记详情和指针/键盘交互

- [x] 4.1 在 `src/components/TradingChart/ui/MarkDetails.tsx` 和 `styles.ts` 显示纯文本详情；标记按钮带 label/time accessible name，支持 hover、focus、click/tap、Enter、Escape 与外部关闭。用 `MarkDetails.test.tsx` 和 `MarkOverlay.test.tsx` 验证提示关闭和焦点返回，运行 `pnpm test MarkDetails.test.tsx MarkOverlay.test.tsx`。
- [x] 4.2 在 `TradingChart.tsx` 处理标记命中，使 cursor 模式标记优先于空白拖拽，同时绘图工具仍优先；用 `TradingChart.test.tsx` 验证激活标记不改变 viewport、crosshair、绘图对象，运行 `pnpm test TradingChart.test.tsx`。

## 5. Playground、文档和发布说明

- [x] 5.1 在 `playground/main.tsx` 添加包含 dividend/earnings 示例的 opt-in feed，验证图上标记、时间轴标记、切换 symbol/interval 和空/不支持状态；手动走查并记录结果。
- [x] 5.2 在 `README.md` 说明 opt-in Datafeed flags、请求范围、类型与示例；新增 `.changeset/chart-marks.md` minor changeset，运行 `pnpm format:check`。

## 6. 集成验证

- [x] 6.1 在 `openspec/changes/chart-marks/tasks.md` 记录浏览器截图、视口和 feed fixture 行为；运行 `openspec validate chart-marks --strict`、`openspec validate --specs` 与 `pnpm check`。

  - 浏览器验收：视口 960×884 CSS px，DPR 1；截图 [event-marks-playground.png](./event-marks-playground.png)。Event marks feed 中 DEMO/5m 显示 2 个 K 线标记和 1 个时间轴三角标记；切换 ALT、15m 后仍显示对应事件。24x7 feed 和静态 bars 均无标记。悬停显示纯文本，点击固定详情，Escape 关闭并将焦点还给标记。
