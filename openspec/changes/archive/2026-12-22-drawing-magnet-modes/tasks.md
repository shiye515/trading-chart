# Tasks

## 1. Magnet mode and OHLC snapping

- [x] 1.1 在 `drawings/types.ts` 将布尔 Magnet 改为 Off/Weak/Strong 模式，并在 `drawings/coordinates.ts` 实现模式化 OHLC 吸附；在 `coordinates.test.ts` 验证 Off 任意价格、Weak 8 CSS px 容差、Strong 远距离吸附、最近 OHLC 和 DPR/对数轴行为。

## 2. Accessible toolbar mode selection

- [x] 2.1 在 `ui/LeftToolbar.tsx` 为 Magnet mode 增加可访问的 radio menu 和当前模式状态；在 `LeftToolbar.test.tsx` 验证 Off/Weak/Strong 选择、键盘操作、焦点返回和默认 Off。

## 3. Chart create and edit integration

- [x] 3.1 在 `TradingChart.tsx` 将 Magnet mode 传到锚点创建和句柄拖动，并保留 body translation；在 `TradingChart.test.tsx` 验证线对象创建/锚点编辑在三种模式下的 OHLC 结果、关闭模式自由定位及 body drag 不吸附。

## 4. Documentation and release note

- [x] 4.1 在 README Drawing tools 文档说明 Off/Weak/Strong 与 Weak 8px 容差，新增 `.changeset/drawing-magnet-modes.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check`、`openspec validate drawing-magnet-modes --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：107 个 unit test files、1462 个 unit tests、11 个 package tests 均通过；lint、format、typecheck、build、publint 和 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `drawing-magnet-modes` after implementation and full verification, before creating the next change.
