# Tasks

## 1. Extended-session metadata and VWAP behavior

- [x] 1.1 在 `datafeed.ts` 为 `SymbolInfo` 增加可选 `extendedSession`；更新 package type tests，验证旧 metadata 仍可解析。
- [x] 1.2 在 `TradingChart.tsx` 按 Regular/Extended mode 选择 context schedule；更新 `VWAP.calculate` 使用所选 schedule，并在 `builtins.test.ts` 验证扩展开盘 reset、缺少 schedule 日界 fallback 与无效 metadata，运行 VWAP tests。
- [x] 1.3 在 `playground/main.tsx` 的 Exchange session feed 提供 `0400-2000:23456`；在 root tests 验证 Extended mode 向 indicator 传入 extended schedule。

## 2. Documentation and versioning

- [x] 2.1 更新 README Extended VWAP 说明并新增 `.changeset/extended-session-vwap.md` minor changeset；运行 `pnpm format:check`。

## 3. Playground acceptance

- [x] 3.1 在 Playground Exchange session feed 中切换 Regular/Extended，确认 VWAP 分别按 09:30/04:00 开盘重新累计并保存 screenshots。
  - Regular 5m VWAP=295.01；Extended 5m=297.04、Extended 1h=296.73。切回 Regular 后值更新；从布局恢复后仍为 Extended 1h 并保留 VWAP。最后返回默认 24x7 DEMO。截图：`vwap-regular-5m.png`、`vwap-extended-5m.png`、`vwap-extended-1h.png`、`vwap-layout-restored.png`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate extended-session-vwap --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、955 个 unit tests 和 10 个 package tests；lint 零警告、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
