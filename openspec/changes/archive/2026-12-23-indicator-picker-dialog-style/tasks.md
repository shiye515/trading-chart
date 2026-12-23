# Tasks

## 1. 指标弹窗样式

- [x] 1.1 在 `src/components/TradingChart/styles.ts` 为 `tc-indicator-picker`、结果列表、结果行和分类文字添加主题化及窄屏样式；在 `styles.test.ts` 覆盖结果列表、悬停/焦点和滚动规则，并在 `IndicatorPickerDialog.test.tsx` 确认结果仍有可访问名称且选择行为不变。
- [x] 1.2 新增 `.changeset/indicator-picker-dialog-style.md` patch changeset；运行 `pnpm changeset status` 确认 changeset 可解析。
- [x] 1.3 在 Playground 浏览器中检查 Indicators 弹窗的 light/dark 主题与 390 CSS 像素视口，确认搜索、结果行层级、键盘焦点、结果区滚动和无横向溢出。

## 2. 集成验证

- [x] 2.1 运行 `pnpm check`、`pnpm exec openspec validate "indicator-picker-dialog-style" --strict` 和 `git diff --check`，确认全部通过。

## Workflow follow-up

- 实现和验证全部完成后，先同步主规格并归档 `indicator-picker-dialog-style`。
