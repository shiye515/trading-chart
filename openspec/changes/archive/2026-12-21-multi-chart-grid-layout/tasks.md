# Tasks

## 1. Grid component

- [x] 1.1 在 `TradingChartGrid.tsx` 实现四种 preset、受控/非受控选择、访问性状态和隐藏面板挂载；在 `TradingChartGrid.test.tsx` 验证按钮状态、panel 可见性、回调与子 chart 状态保留。

## 2. Package integration

- [x] 2.1 在 `styles.ts` 添加 grid/control styles，在 `src/components/TradingChart/index.ts` 和 `src/index.ts` 导出组件与类型；在 `tests/package/index.test.ts` 和 `layout-types.test.ts` 验证 ESM/CJS 与公开声明。

## 3. Playground acceptance

- [x] 3.1 在 `playground/main.tsx` 用四个独立 `TradingChart` 组成默认单图 grid；在 Playground 验证单图、双列、双行、四图布局和隐藏面板状态恢复，保存截图并恢复默认 DEMO。
  - Playground 验证单图、双列、双行、四图切换；第二个 panel 的 Line 样式在隐藏后恢复，最后回到单图 24×7 DEMO。截图：`multi-chart-four-panel.png`。

## 4. Documentation and package

- [x] 4.1 更新 README chart composition，新增 `.changeset/multi-chart-grid-layout.md` minor changeset，运行 `pnpm format:check` 与 `pnpm test:package`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate multi-chart-grid-layout --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：83 个测试文件、1051 个 unit tests 和 11 个 package tests；lint 零警告，typecheck、coverage、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（6 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
