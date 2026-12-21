# Tasks

## 1. Fibonacci Extension model and math

- [x] 1.1 在 `drawings/types.ts` 增加 `fibonacciExtension`，更新 `layoutState.ts` 和 `layoutState.test.ts` 为三锚点 round trip/错误锚点数测试，运行 `pnpm test layoutState.test.ts`。
- [x] 1.2 新增 Fibonacci Extension calculation helper/tests，验证固定比例 bullish/bearish targets、log mode 和非正价格拒绝，运行对应 tests。

## 2. Rendering and selection

- [x] 2.1 在 `drawings/renderer.ts` 从第三锚点时间向右绘制默认 extension levels 与标签；更新 `renderer.test.ts` 覆盖方向、价格标签、右边界和 log mode，运行对应 tests。
- [x] 2.2 在 `drawings/hitTest.ts` 命中所有可见 extension levels 并优先三锚点 handles；更新 `hitTest.test.ts` 覆盖各 level 和端点，运行对应 tests。

## 3. Toolbar and chart interaction

- [x] 3.1 在 `LeftToolbar.tsx` 增加 Fibonacci Extension 入口和图标；更新 LeftToolbar tests 覆盖可用、激活和回调，运行对应 tests。
- [x] 3.2 在 `TradingChart.tsx` 接入三次点击预览/提交、逐点预览、Escape 取消；root tests 覆盖 bullish 创建、视野不变，math tests 覆盖 bearish 与 log projection。
- [x] 3.3 更新 root tests 覆盖 body move、Undo/Redo、品种清理和布局保存/恢复；hit tests 覆盖三个锚点，运行对应 tests。

## 4. Documentation and versioning

- [x] 4.1 更新 `README.md` Fibonacci drawing 使用说明，新增 `.changeset/fibonacci-extension-tool.md` minor changeset，运行 `pnpm format:check`。

## 5. Playground acceptance

- [x] 5.1 在 Playground 创建 bullish 与 bearish Extension，检查三锚点预览/目标 levels、log scale、编辑、Undo/Redo 和布局恢复；截图存入本 change 并记录结果。
  - 使用 `Custom memory adapter` 创建 bullish 和 bearish Trend-Based Fib Extension，切换 Log scale 后仍可显示；保存双对象布局、移除并恢复后 Object tree 显示两对象。页面刷新回默认 DEMO。截图：`fibonacci-extension-preview.png`、`fibonacci-extension-bullish.png`、`fibonacci-extension-bearish-preview.png`、`fibonacci-extension-bearish.png`、`fibonacci-extension-log.png`、`fibonacci-extension-layout.png`。编辑及 Undo/Redo 由 root interaction test 验证。

## 6. Integration verification

- [x] 6.1 运行 `pnpm check` 与 `openspec validate fibonacci-extension-tool --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，并记录结果。
  - `pnpm check` 通过：74 个测试文件、764 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 通过。strict change 校验有效；全量 specs 3/3 通过（有三条既有长文本提示）；`git diff --check` 和 `pnpm format:check` 通过。publint 无阻断问题并建议补 `engines.node`；GitHub Actions 待首次 push 后验证。
