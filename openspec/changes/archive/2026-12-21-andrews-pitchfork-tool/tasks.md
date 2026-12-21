# Tasks

## 1. Pitchfork geometry and drawing lifecycle

- [x] 1.1 在新建的 `drawings/pitchfork.ts` 实现三条前向射线的中位线/边界几何和 plot clipping；在 `pitchfork.test.ts` 覆盖水平、斜率、竖直和 viewport clipping。
- [x] 1.2 将 `pitchfork` 加入 `DrawingType`、Geometric shapes 菜单和三锚点工具；在 `renderer.ts`、`hitTest.ts`、`layoutState.ts` 和 `TradingChart.tsx` 实现渲染、命中、三次点击预览、取消与持久化，并添加 renderer/menu/root/layout tests。

## 2. Documentation and package

- [x] 2.1 更新 README 几何绘图工具说明，新增 `.changeset/andrews-pitchfork-tool.md` minor changeset，运行 `pnpm format:check` 与 `pnpm test:package`。

## 3. Playground acceptance

- [x] 3.1 在 Playground 三次点击创建 Pitchfork，编辑一个 pivot、检查三条射线和边界裁切，保存并恢复布局；保存截图。
  - 三次点击后 Object tree 显示 Andrews' Pitchfork 1；移动上边界 pivot 并保存布局后，第一次 Undo 恢复移动且保留对象，第二次 Undo 移除对象；恢复布局后 Pitchfork 再次出现。最终回到默认 24x7 DEMO。截图：`andrews-pitchfork-created.png`、`andrews-pitchfork-moved.png`、`andrews-pitchfork-restored.png`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate andrews-pitchfork-tool --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：76 个测试文件、986 个 unit tests 和 10 个 package tests；lint 零警告，typecheck、coverage、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（6 条既有长文本提示）；`pnpm format:check` 和 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
