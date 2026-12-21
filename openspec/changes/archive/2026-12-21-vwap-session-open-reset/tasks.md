# Tasks

## 1. Session context and VWAP reset

- [x] 1.1 在 `IndicatorCalculationContext` 增加可选 session、mode、interval duration 并由 `TradingChart.tsx` 传递；在 `calculate.test.ts` 验证旧 definition 兼容及 context forwarding。
- [x] 1.2 在 `sessions.ts` 实现交易所本地 session open bucket 定位；在 `sessions.test.ts` 验证 1h bucket 包含 09:30 开盘、DST、overnight/split schedule 与无效 schedule fallback。
- [x] 1.3 更新 `VWAP.calculate` 使用 session-open key；在 `builtins.test.ts` 验证 regular open bucket reset、下一个 bucket 延续、24x7/extended 日界 fallback 和 overflow recovery，运行 VWAP tests。

## 2. Documentation and versioning

- [x] 2.1 更新 README reset 说明及 `.changeset/vwap-session-open-reset.md` minor changeset；运行 `pnpm format:check`。

## 3. Playground acceptance

- [x] 3.1 使用分段 session datafeed 在 Playground 验证 VWAP 于 regular open 所在 bar reset；检查 5m/1h 并保存截图。
  - Exchange session feed 的 session 显示 Regular；5m VWAP=294.80，1h VWAP=294.58。1h bucket 对齐开盘的行为由 unit test 确认；布局保存、移除再恢复后保留 1h 和 VWAP。最后返回 24x7 DEMO。截图：`vwap-5m-session.png`、`vwap-1h-session.png`、`vwap-session-restored.png`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate vwap-session-open-reset --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、955 个 unit tests 和 10 个 package tests；lint 零警告、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
