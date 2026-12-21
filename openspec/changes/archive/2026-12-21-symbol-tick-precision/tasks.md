# Tasks

## 1. Tick-size precision helper

- [x] 1.1 在 `format.ts` 新增从 minMove/priceScale 计算 0–10 位精度的纯 helper；在 `format.test.ts` 验证整数、0.05、0.25、非法元数据和不可精确表示的 tick fallback。

## 2. Apply automatic precision to price readouts

- [x] 2.1 在 `TradingChart.tsx` 把已解析 SymbolInfo 的 tick precision 传入 `Legend.tsx`、`renderer.ts`、drawing labels 和 price-alert text；在 `TradingChart.test.tsx` 验证精细 tick 的 OHLC/latest/crosshair/alert raw price、explicit override precedence 和 raw callback/data 不变。
- [x] 2.2 在 `renderer.test.ts` 验证 regular/log labels 使用 metadata decimals、percent/indexed labels继续按 scale step；在 `Legend.test.tsx` 验证 raw legend/change formatting，`format.test.ts` 验证 missing/invalid metadata fallback。

## 3. Documentation

- [x] 3.1 更新 README Price precision 章节说明 auto min-tick precision 与缺 metadata fallback；运行 `pnpm format:check`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate symbol-tick-precision --strict`；同步 component delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：91 个测试文件、1214 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
