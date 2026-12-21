# Tasks

## 1. Stochastic calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 新增 stochastic 定义，计算 14/3/3 默认 raw %K、平滑 %K 和 %D；在 `builtins.test.ts` 覆盖公式、窗口预热、无效 OHLC、flat range 与自定义周期，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 `builtins.test.ts`、picker/root 和 `src/index.test.ts` 验证七个 built-ins、三项 inputs 和两条 line plots，运行相应 tests。

## 2. Pane references and layout

- [x] 2.1 更新 `indicatorRenderer.ts` 与测试，给 stochastic pane 增加 20/80 参考线并验证 0..100 刻度与两条线，运行 `pnpm test indicators/indicatorRenderer.test.ts`。
- [x] 2.2 更新 `indicators/layout.test.ts` 验证 Stochastic 独立占用副图并与现有 panes 堆叠，运行对应 tests。

## 3. Chart indicator lifecycle

- [x] 3.1 更新 root tests 验证 picker 添加、settings 修改输入、图例值和移除，运行 `pnpm test TradingChart.test.tsx -t Stochastic`。
- [x] 3.2 更新 root/layout tests 验证 data revision、interval change、layout restore 和 template application 保留 Stochastic 配置。

## 4. Documentation and versioning

- [x] 4.1 更新 README 内置指标说明，新增 minor changeset，运行 `pnpm format:check`。

## 5. Playground acceptance

- [x] 5.1 在 Playground 添加 Stochastic，修改 lookback/smoothing，验证 `%K/%D`、20/80 guides、独立轴和周期更新；截图存入本 change 并记录结果。
  - 使用内存适配器添加指标并设置 10/2/4；图例显示 `%K/%D`，切换至 1h 后输出更新为 `%K 84.95 / %D 88.28`。页面返回默认 DEMO。截图：`stochastic-oscillator-playground.png`、`stochastic-oscillator-hourly.png`。

## 6. Integration verification

- [x] 6.1 运行 `pnpm check` 与 `openspec validate stochastic-oscillator-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，并记录结果。
  - `pnpm check` 通过：75 个测试文件、796 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 通过。strict change 校验有效；全量 specs 3/3 通过（有三条既有长文本提示）；`git diff --check` 和 `pnpm format:check` 通过。publint 无阻断问题并建议补 `engines.node`；GitHub Actions 待首次 push 后验证。
