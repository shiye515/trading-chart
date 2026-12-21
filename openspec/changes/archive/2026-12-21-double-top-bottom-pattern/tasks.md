# Tasks

## 1. Pattern geometry

- [x] 1.1 在 `drawings/doubleTopBottom.ts` 实现 top/bottom 分类、有效锚点校验及 outline/neckline 路径；在 `doubleTopBottom.test.ts` 验证顶部、底部、无效序列和射线几何。

## 2. Multi-anchor integration

- [x] 2.1 在 `drawings/types.ts`、`renderer.ts`、`hitTest.ts` 和 `layoutState.ts` 接入 `doubleTopBottomPattern`；在 renderer/hit/layout tests 验证预览、标签、命中和三锚点序列化。
- [x] 2.2 在 `TradingChart.tsx` 接入三点提交校验，在 `DrawingToolMenu.tsx`、`ObjectTreeDialog.tsx` 和 `quickSearchCommands.ts` 添加 UI 入口；在 menu/search/root tests 验证有效/无效序列、编辑、history 和布局恢复。

## 3. Documentation and package

- [x] 3.1 更新 README Patterns tools，新增 `.changeset/double-top-bottom-pattern.md` minor changeset，运行 `pnpm format:check` 与 `pnpm test:package`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 创建 Double Top 与 Double Bottom，验证 outline、neckline 和 labels；保存截图并恢复默认 DEMO。
  - Playground 5m 下已创建 top 与 bottom 两个对象，Object Tree 显示两项；页面恢复默认 24×7 DEMO。截图：`double-top-bottom-top-and-bottom.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate double-top-bottom-pattern --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：80 个测试文件、1029 个 unit tests 和 10 个 package tests；lint 零警告，typecheck、coverage、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（6 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
