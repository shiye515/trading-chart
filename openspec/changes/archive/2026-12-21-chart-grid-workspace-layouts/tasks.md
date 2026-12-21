# Tasks

## 1. Workspace storage

- [x] 1.1 在 `chartGridLayouts.ts` 定义 workspace record/storage API、localStorage adapter、版本校验和稳定 id；在 `chartGridLayouts.test.ts` 验证空列表、保存/读取/删除、损坏数据与重复 id。
- [x] 1.2 在 `TradingChart/index.ts`、`src/index.ts` 导出 grid storage API；在 `tests/package/index.test.ts` 与 `layout-types.test.ts` 覆盖 ESM/CJS 运行时、声明和 localStorage helper。

## 2. Child chart state capture

- [x] 2.1 在 `TradingChartGridPanelContext.tsx` 定义私有子图控制器；在 `TradingChart.tsx` 注册序列化状态与异步 prepare/commit restore，复用现有 layout-state schema；在 `TradingChartGrid.test.tsx` 通过真实 `TradingChart` 子图验证 capture/restore 并覆盖准备阶段失败无副作用。
- [x] 2.2 在 `TradingChartGrid.tsx` 注册每个 panel 控制器；保存预设、分区比例与按 panel 顺序的图表配置；restore 先校验数量并准备所有子图，再统一应用；在 `TradingChartGrid.test.tsx` 验证完整恢复、失败无部分改变、面板不匹配和未知 React child 禁用状态。

## 3. Workspace controls

- [x] 3.1 在 `ChartGridWorkspaceDialogs.tsx` 实现可访问的保存名称与工作区管理对话框，在 `TradingChartGrid.tsx` 接入 Save grid layout / Chart grid layouts；在 `TradingChartGrid.test.tsx` 验证存储缺失时禁用、列表/加载/删除及错误提示。
- [x] 3.2 在 `styles.ts` 复用 chart-grid controls 和 layout-dialog 样式；在 `playground/main.tsx` 提供 grid 存储并用四个独立图表验收保存 DEMO/ACME/ALT/DEMO、改变布局与品种后恢复全部设置。
  - Playground 保存四图、55/45 列比例、55/45 行比例，以及 ACME 的 Line/1h 配置；临时改为双行、Candles/5m 后加载，确认原网格、比例、各 panel 品种与样式/周期恢复。之后删除 QA 工作区并恢复默认单图 DEMO。截图：`chart-grid-workspace-restored.png`。

## 4. Documentation and package

- [x] 4.1 更新 README workspace storage API 与 example，新增 `.changeset/chart-grid-workspace-layouts.md` minor changeset，运行 `pnpm format:check` 与 `pnpm test:package`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate chart-grid-workspace-layouts --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：85 个测试文件、1070 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 和 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（6 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
