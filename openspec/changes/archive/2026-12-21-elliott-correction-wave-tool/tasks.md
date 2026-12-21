# Tasks

## 1. Correction-wave geometry

- [x] 1.1 在 `drawings/elliottCorrectionWave.ts` 实现 0/A/B/C 标签、四点路径和时间顺序校验；在 `elliottCorrectionWave.test.ts` 验证标签、部分预览和无效顺序。

## 2. Drawing integration

- [x] 2.1 在 `drawings/types.ts`、`renderer.ts`、`hitTest.ts` 和 `layoutState.ts` 接入 `elliottCorrectionWave` 四锚点对象；在 renderer/hit/layout tests 验证路径、标签、命中和序列化。
- [x] 2.2 在 `TradingChart.tsx` 接入四点数量与严格递增时间校验，在 `DrawingToolMenu.tsx`、`ObjectTreeDialog.tsx` 和 `quickSearchCommands.ts` 添加入口；在 menu/search/root tests 验证四次创建、预览、Escape、无效顺序、history 和布局恢复。

## 3. Documentation and package

- [x] 3.1 更新 README Patterns tools，新增 `.changeset/elliott-correction-wave-tool.md` minor changeset，运行 `pnpm format:check` 与 `pnpm test:package`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 创建 0–A–B–C correction wave 并验证四个标签、编辑和 Object Tree；保存截图并恢复默认 DEMO。
  - Playground 刷新后完成四点 correction wave，Object Tree 显示 Elliott Correction Wave 1；恢复默认 24×7 DEMO。截图：`elliott-correction-wave-playground.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate elliott-correction-wave-tool --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：82 个测试文件、1047 个 unit tests 和 10 个 package tests；lint 零警告，typecheck、coverage、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（6 条既有长文本提示）；`pnpm format:check` 和 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
