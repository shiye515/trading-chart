# Tasks

## 1. Comparison data lifecycle

- [x] 1.1 在 `src/components/TradingChart/useDatafeed.ts` 增加多符号比较数据会话，复用既有历史汇总、分页和订阅清理；更新 `useDatafeed.test.tsx` 覆盖多路数据、周期/session 切换、失败隔离和移除后各订阅只取消一次，运行 `pnpm test useDatafeed.test.tsx`。
- [x] 1.2 在 `src/components/TradingChart/syntheticDatafeed.ts` 增加离线、确定性的 ACME 与 ALT 序列并保持 DEMO 数据不变；更新 `syntheticDatafeed.test.ts` 覆盖搜索、解析、各自价格和独立订阅，运行 `pnpm test syntheticDatafeed.test.ts`。

## 2. Comparison normalization and rendering

- [x] 2.1 新建 `src/components/TradingChart/comparison.ts` 计算 UTC 时间对齐、可见区间首个有效收盘基准和主图价格轴映射；新建 `comparison.test.ts` 覆盖基准、缺口、错开时间和空数据，运行 `pnpm test comparison.test.ts`。
- [x] 2.2 在 `src/components/TradingChart/renderer.ts` 接入比较序列范围与 Canvas 折线；更新 `renderer.test.ts` 覆盖多颜色、自动适配、百分比值、缺口和主图样式共存，运行 `pnpm test renderer.test.ts`。

## 3. Compare search and legend

- [x] 3.1 在 `src/components/TradingChart/ui/TopToolbar.tsx` 启用 Compare 入口，并在 `SymbolSearchDialog.tsx` 支持比较模式标题/选择；更新两个组件的测试，覆盖有无 Datafeed、搜索选择和可访问状态，运行 `pnpm test TopToolbar.test.tsx SymbolSearchDialog.test.tsx`。
- [x] 3.2 在 `TradingChart.tsx` 管理多比较符号、百分比轴联动和主品种切换后的保留；更新 `Legend.tsx` 或新增 `ComparisonLegend.tsx` 展示相对涨跌及移除操作，扩展 `TradingChart.test.tsx` 验证主图不变、重复项不添加、交叉光标和移除，运行对应 root/UI tests。

## 4. Layout persistence

- [x] 4.1 在 `layoutState.ts` 添加可选 `comparisonSymbols` 序列化和旧布局默认值；更新 `layoutState.test.ts`、`TradingChart.test.tsx` 覆盖布局保存/加载后按当前 Datafeed 重建比较序列，运行 `pnpm test layoutState.test.ts TradingChart.test.tsx`。

## 5. Documentation and package versioning

- [x] 5.1 更新 `README.md` Compare 使用说明，新增 `.changeset/symbol-comparison.md` minor changeset，运行 `pnpm format:check`。

## 6. Playground acceptance

- [x] 6.1 在本地离线 Playground 用 Datafeed 搜索并添加两个比较品种，验收百分比轴、颜色/图例、移除、主品种切换和布局保存/加载；缺失时间点由 normalization/renderer 单测覆盖；截图存入本 change 并记录结果。
  - 使用 `http://localhost:5174/` 和 custom in-memory layout adapter。ACME 与 ALT 同时显示为不同颜色，百分比轴激活；移除 ACME 后 ALT 保留。主品种 DEMO→ACME 后 ALT 保留并重新加载；保存 Compare QA 布局、移除 ALT 后加载，ALT 恢复。合成行情没有自然时间缺口，缺口/不补行情由 `comparison.test.ts` 和 `renderer.test.ts` 验证。临时布局和比较项已清除。截图：`compare-two-symbols.png`、`compare-layout-restore.png`。

## 7. Integration verification

- [x] 7.1 运行 `pnpm check`、`openspec validate symbol-comparison --strict`、`openspec validate --specs` 与 `git diff --check`，并将结果记录在本文件。
  - `pnpm check` 通过：lint 0 warning/error、格式/typecheck/build 通过，65 个测试文件、643 个单测和 10 个 package tests 通过；publint/attw 无问题（publint 仅建议补 `engines.node`）。严格 change 校验有效，全量 specs 3/3 通过，另有两条非阻断长文本提示；`git diff --check` 通过。GitHub Actions 尚未首次运行，须在首次 push 后确认。
