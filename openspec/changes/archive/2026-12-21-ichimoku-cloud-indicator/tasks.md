# Tasks

## 1. Ichimoku calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 9/26/52/26 默认 periods 的 Tenkan/Kijun/Senkou A/B/Chikou 计算并加入 `BUILTIN_INDICATORS`；在 `builtins.test.ts` 覆盖默认值、可调长度、warm-up 和无效 OHLC。
- [x] 1.2 在 `TradingChart.test.tsx` 验证 Ichimoku 出现在 picker、Quick Search 可添加，settings 可编辑四个输入，layout 保存/恢复输入值。

## 2. Displaced overlay and cloud rendering

- [x] 2.1 在 `renderer.ts` / indicator overlay autoscale 实现 Ichimoku 按 bar index 的 Senkou 前移、Chikou 后移和可见区间取值；在 `renderer.test.ts` 验证投影 x 位置、云层 bullish/bearish 分色、warm-up gap 与 plot clipping。

## 3. Documentation and release note

- [x] 3.1 在 README Indicators 列表、参数表与图形说明记录 Ichimoku periods 和 line displacement；新增 `.changeset/ichimoku-cloud-indicator.md` minor changeset 并运行 `pnpm format:check`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate ichimoku-cloud-indicator --strict`；同步 component delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：88 个测试文件、1171 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
