# Tasks

## 1. Clear action consistency

- [x] 1.1 在 `TradingChart.tsx` 统一 toolbar、context menu 和 Quick Search 的 clear-all callback；在 `TradingChart.test.tsx` 验证对象/选择/preview/rectangle gesture 清除、undo 恢复及全局绘图模式保留。
- [x] 1.2 在 `LeftToolbar.tsx` 为空绘图禁用态提供准确说明；在 `LeftToolbar.test.tsx` 验证 aria-disabled 与无对象原因。

## 2. Documentation and package

- [x] 2.1 更新 README clear-all drawing 行为，新增 `.changeset/clear-all-drawings-feedback.md` patch changeset，运行 `pnpm format:check` 和 `pnpm test:package`。

## 3. Playground acceptance

- [x] 3.1 在 Playground 清除多个对象并验证预览不残留；确认 Undo 可恢复对象，保存截图并恢复默认 DEMO。
  - Playground 清除 Horizontal line 与 Rectangle 后 Object Tree 为空，Undo 一步恢复两项；最终恢复默认 24×7 DEMO 与 browser localStorage。截图：`clear-all-empty.png`、`clear-all-undo.png`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate clear-all-drawings-feedback --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：77 个测试文件、1002 个 unit tests 和 10 个 package tests；lint 零警告，typecheck、coverage、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（6 条既有长文本提示）；`pnpm format:check` 和 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
