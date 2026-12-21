# Tasks

## 1. Five-anchor tool and persistence

- [x] 1.1 在 `drawings/types.ts` 和 `DrawingToolMenu.tsx` 增加 Head and Shoulders 工具；在 `TradingChart.tsx` 按 5 个 anchor 放置并验证前四击不提交、第五击提交、Escape 取消和来源时间/价格锚点。
- [x] 1.2 在 `drawings/renderer.ts` 绘制五点开放轮廓与虚线颈线，在 `drawings/hitTest.ts` 支持两类路径命中，并在 `layoutState.ts` 验证五锚点；在 renderer、hitTest、DrawingToolMenu、layout/root tests 覆盖编辑和持久化。

## 2. Documentation and package

- [x] 2.1 更新 README Patterns 工具说明和 `.changeset/head-and-shoulders-pattern.md` minor changeset；运行 `pnpm format:check` 与 `pnpm test:package`。

## 3. Playground acceptance

- [x] 3.1 在 Playground 通过五次点击创建 Head and Shoulders，检查颈线、编辑一个 pivot、保存并恢复布局；保存截图。
  - 五次点击后 Object tree 显示 Head and Shoulders pattern 1；移动 head pivot 后保存布局，Undo 两次移除对象，再恢复布局后对象再次出现。最终返回默认 24x7 DEMO。截图：`head-and-shoulders-created.png`、`head-and-shoulders-moved.png`、`head-and-shoulders-restored.png`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate head-and-shoulders-pattern --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、978 个 unit tests 和 10 个 package tests；lint 零警告，typecheck、coverage、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（6 条既有长文本提示）；`pnpm format:check` 和 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
