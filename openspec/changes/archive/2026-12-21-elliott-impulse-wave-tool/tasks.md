# Tasks

## 1. Wave geometry

- [x] 1.1 在 `drawings/elliottImpulseWave.ts` 实现 wave 0–5 的路径、锚点标签和时间顺序校验；在 `elliottImpulseWave.test.ts` 验证六个转折点、部分预览和无效顺序。

## 2. Drawing integration

- [x] 2.1 在 `drawings/types.ts`、`renderer.ts`、`hitTest.ts` 和 `layoutState.ts` 接入 `elliottImpulseWave` 六锚点对象；在 renderer/hit/layout tests 验证标签、连线、命中、编辑和序列化。
- [x] 2.2 在 `TradingChart.tsx` 接入六点数量与严格递增时间校验，在 `DrawingToolMenu.tsx`、`ObjectTreeDialog.tsx` 和 `quickSearchCommands.ts` 添加入口；在 menu/search/root tests 验证六次创建、预览、Escape、无效顺序、history 和布局恢复。

## 3. Documentation and package

- [x] 3.1 更新 README Patterns tools，新增 `.changeset/elliott-impulse-wave-tool.md` minor changeset，运行 `pnpm format:check` 与 `pnpm test:package`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 创建六个波点并验证 0–5 标签、编辑和 Object Tree；保存截图并恢复默认 DEMO。
  - Playground 刷新后完成六点波形，Object Tree 显示 Elliott Impulse Wave 1；恢复默认 24×7 DEMO。截图：`elliott-impulse-wave-playground.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate elliott-impulse-wave-tool --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：81 个测试文件、1038 个 unit tests 和 10 个 package tests；lint 零警告，typecheck、coverage、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（6 条既有长文本提示）；`pnpm format:check` 和 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
