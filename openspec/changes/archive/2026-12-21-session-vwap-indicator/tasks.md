# Tasks

## 1. Calculation context and VWAP formula

- [x] 1.1 在 `indicators/types.ts` 增加可选 `IndicatorCalculationContext` 并更新 `calculate.ts` 传递 context；在 `calculate.test.ts` 验证 two-argument definitions 仍可工作且 context 可到达，运行相关 tests。
- [x] 1.2 在 `indicators/builtins.ts` 实现 session VWAP；在 `builtins.test.ts` 验证 HLC3 权重、交易所本地日期 reset、缺省 UTC、零成交量、非法数据和溢出恢复，运行 `pnpm test builtins.test.ts`。

## 2. Registration and chart integration

- [x] 2.1 更新 `TradingChart.tsx` 传递 resolved exchange timezone；注册 VWAP 并更新 `builtins.test.ts`、picker/root、`src/index.test.ts` 与 package tests，验证 `vwap` overlay ID，运行相关 tests。
- [x] 2.2 在 `TradingChart.test.tsx` 验证 VWAP 线使用主价格轴、time alignment 和 exchange timezone context，运行 VWAP focused tests。

## 3. Documentation and versioning

- [x] 3.1 更新 README built-in list 和 VWAP reset/formula note，新增 `.changeset/session-vwap-indicator.md` minor changeset，运行 `pnpm format:check`。
  - README 已说明 HLC3、交易所本地日期 reset、UTC fallback、无效 bar 和零成交量；minor changeset 已添加。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 VWAP，切换 interval 并比较日界重置；确认主价格窗格叠加线和 layout restore，截图存入本 change 并记录结果。
  - 使用内存适配器在 5m DEMO 添加 VWAP，值为 302.79；切到 1h 后为 302.55。单元测试覆盖纽约时区跨本地日边界 reset；layout 恢复到 5m 并显示 VWAP，最后返回默认 DEMO。截图：`vwap-5m.png`、`vwap-1h.png`、`vwap-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate session-vwap-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、950 个 unit tests 和 10 个 package tests；lint 零警告、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
