# Tasks

## 1. 序列模型

- [x] 1.1 新建 `seriesStyles.ts` 和 `seriesStyles.test.ts`，覆盖 13 种样式顺序、显示价格范围、平均 K 线递推与输入不变性。运行 `pnpm exec vitest run seriesStyles`。

## 2. 绘制

- [x] 2.1 扩展 `theme.ts`、`src/test/fake2d.ts` 和 `renderer.ts`，实现棒、空心蜡烛、高低价、价格柱和平均蜡烛绘制。以 `renderer.test.ts` 验证形状、颜色、成交量层级，运行 `pnpm exec vitest run renderer`。
- [x] 2.2 在 `renderer.ts` 接入折线、标记线、阶梯线、面积、HLC 面积与基线，覆盖裁剪、主题、单点及空数组。运行 `pnpm exec vitest run renderer`。

## 3. 组件接入

- [x] 3.1 新建 `ui/StyleMenu.tsx` 与测试，在 `ui/TopToolbar.tsx` 接入样式入口和原创图标，验证菜单顺序、键盘、单选及焦点。运行 `pnpm exec vitest run StyleMenu TopToolbar`。
- [x] 3.2 在 `TradingChart.tsx` 和两个 `index.ts` 接入属性与类型，联动图例、光标和坐标轴。以 `TradingChart.test.tsx` 和 `src/index.test.ts` 验证受控行为、视野保持、样式切换及导出。运行 `pnpm test`。
- [x] 3.3 更新 `README.md` 和 `.changeset/series-styles.md`，说明 13 个标识、默认值、受控用法与平均 K 线。运行 `pnpm format:check`。

## 4. 联合验收

- [x] 4.1 用 `pnpm playground` 在浏览器逐项切换样式，检查明暗主题、图例、菜单互斥与视野，记录与参考页差异。
- [x] 4.2 运行 `openspec validate series-styles --strict` 与 `pnpm check`，确认构建与两种包入口测试通过。

### 验收记录

2026-12-14 在 1920×884 完成 39 次样式切换，菜单顺序与参考页的 13 项一致。固定一天范围时，每个主题的 13 种主图像素各不相同，时间轴像素一致，周期保持 1m，1d 高亮未丢失。首次调整窗口后 1h 时间轴出现一次差异，固定尺寸后未复现。样式与周期菜单互斥，键盘切换后焦点归还。平均 K 线收盘由 305.72 变为 305.66，成交量保持 1.16K。配色与图标独立绘制，走势使用合成数据，未逐像素匹配参考页。289 个单元测试、4 个包测试通过，13 组 ESM 与 CommonJS 服务端渲染结果一致。
