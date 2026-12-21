# Tasks

## 1. Grid price-range controller

- [x] 1.1 在 `TradingChartGridPanelContext.tsx` 增加 symbol getter 与 manual price-range publish/apply controller；在 `TradingChartGrid.tsx` 加入 `syncPriceScale`（默认 false），仅给可见同品种 sibling 广播；在 `TradingChartGrid.test.tsx` 覆盖默认关闭、不同 symbol、hidden panel 与源面板排除。
- [x] 1.2 在 `TradingChart.tsx` 的价格轴拖动后发布 raw manual range；接收端仅更新 manual range、保留自身轴模式/侧/倒置/时间视野，并在 log 范围无效时忽略；在 `TradingChart.test.tsx` 验证不回环和无效 log 范围不变。

## 2. Integration tests and Playground

- [x] 2.1 在 `TradingChart.test.tsx` 用真实网格验证同品种价格轴拖动后两面板数值范围一致、其他品种保持独立；在 `tests/package/layout-types.test.ts` 覆盖 `syncPriceScale` 公共类型。
- [x] 2.2 在 `playground/main.tsx` 为 grid 开启 price-scale sync；在 DEMO/ACME/ALT/DEMO 四宫格拖动一个 DEMO 的价格轴，验证另一个 DEMO 同步而 ACME/ALT 不变，截图并恢复默认单图 DEMO。
  - Playground 拖动源 DEMO 价格轴后，两个 DEMO 面板的 Auto scale 均切到 manual；ACME/ALT 仍为 auto。截图：`chart-grid-price-scale-sync-verified.png`。随后恢复单图 24×7 DEMO。

## 3. Documentation and package

- [x] 3.1 更新 README `syncPriceScale` behavior，新增 `.changeset/chart-grid-price-scale-sync.md` minor changeset，运行 `pnpm format:check` 与 `pnpm test:package`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate chart-grid-price-scale-sync --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：86 个测试文件、1094 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（6 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
