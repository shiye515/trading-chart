# Tasks

## 1. Volume Profile calculation and registration

- [x] 1.1 在 `volumeProfile.ts` 实现 visible bars raw OHLCV 到 price bins、up/down volume、POC 和 value area 的纯计算；在 `volumeProfile.test.ts` 验证均分分配、平价 bar、POC ties、value-area 扩展和 invalid/zero-volume bars。
- [x] 1.2 在 `indicators/builtins.ts` 注册 `volumeProfileVisibleRange` 与 Rows/Value Area inputs，在 `IndicatorLegend.tsx` 保留设置/移除控制但隐藏空的逐时点值；更新 `builtins.test.ts` 与 indicator legend tests 验证默认 inputs、目录注册和合法 definition。

## 2. Viewport-driven overlay rendering

- [x] 2.1 在 `renderer.ts` 接入 raw source bars 与专用 profile painter，右锚定绘制 up/down rows、POC 和 value-area boundaries；在 `renderer.test.ts` 验证可见范围变化、price scale 不变和 plot clipping。
- [x] 2.2 在 `TradingChart.test.tsx` 验证 overlay 随 pan/zoom、interval/data 更新重算，支持 transformed styles 且不改变 viewport。

## 3. Study integration, docs and release note

- [x] 3.1 在 `TradingChart.test.tsx` 验证 picker/Quick Search 可添加、Rows/Value Area 可编辑并由 layout 保存/恢复；更新 README Indicators 描述并新增 `.changeset/visible-range-volume-profile.md` minor changeset，运行 `pnpm format:check`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate visible-range-volume-profile --strict`；同步 component delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：91 个测试文件、1193 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
