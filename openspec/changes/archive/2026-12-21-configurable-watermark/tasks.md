# Tasks

## 1. Watermark rendering and public prop

- [x] 1.1 在 `TradingChart.tsx` 增加可选 `watermark` prop 并传入 `MainRenderInput`，在 `renderer.ts` 绘制低对比度居中文本；在 `renderer.test.ts` 与 `TradingChart.test.tsx` 验证默认隐藏、prop 更新、light/dark theme 和不改变 viewport/hit testing。
- [x] 1.2 在 `src/components/TradingChart/index.ts` 与 `src/index.ts` 暴露 prop 类型契约；更新 `tests/package/layout-types.test.ts` 并运行 `pnpm build && pnpm test:package` 验证 ESM/CommonJS 声明。

## 2. Documentation and release note

- [x] 2.1 更新 README chart options 并新增 `.changeset/configurable-watermark.md` minor changeset；运行 `pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate configurable-watermark --strict`；同步 component/package deltas 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：88 个测试文件、1162 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
