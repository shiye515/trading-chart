# Tasks

## 1. Drawing type and placement lifecycle

- [x] 1.1 在 `drawings/types.ts`、`DrawingToolMenu.tsx` 和 `quickSearchCommands.ts` 注册 `fixedRangeVolumeProfile`，添加两次不同 bar 点击的 preview/commit；在 `TradingChart.test.tsx` 与 `DrawingToolMenu.test.tsx` 验证菜单、Quick Search、多锚点完成和同 bar 拒绝。
- [x] 1.2 在 `drawings/coordinates.ts`、`hitTest.ts`、`layoutState.ts` 接入双锚点移动/端点编辑/持久化；在 drawing history、layout 与 `TradingChart.test.tsx` 验证选中、编辑、锁定/隐藏、Undo/Redo、布局保存恢复和 symbol cleanup。

## 2. Fixed profile calculation and rendering

- [x] 2.1 在 `volumeProfile.ts` 增加固定 inclusive time-range 选 bar helper，并在 `volumeProfile.test.ts` 验证逆序锚点、端点包含和无重叠数据。
- [x] 2.2 在 `drawings/renderer.ts` 复用 profile calculator 绘制固定区间 bins、up/down rows、POC/value area；在 `drawings/renderer.test.ts` 验证端点锚定、price mapping 和 clipping。

## 3. Documentation and release note

- [x] 3.1 更新 README 的 drawing tool list and volume-profile estimate说明，新增 `.changeset/fixed-range-volume-profile.md` minor changeset；运行 `pnpm format:check`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate fixed-range-volume-profile --strict`；同步 component delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：92 个测试文件、1197 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
