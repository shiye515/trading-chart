# Tasks

## 1. CCI calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 新增 CCI 定义，period 默认 20、Typical Price、均值和 mean deviation 计算，零偏差输出 0；在 `builtins.test.ts` 覆盖公式、首个完整窗口、常数价格、无效窗口恢复及自定义 period，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 built-in registry、picker/root、`src/index.test.ts` 和 package tests 验证 CCI 注册、输入和 separate pane，运行相应 tests。

## 2. CCI pane and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 与测试添加 ±100 guide lines，确认 scale 覆盖参考值且不裁剪越界 CCI，运行 `pnpm test indicators/indicatorRenderer.test.ts`。
- [x] 2.2 更新 layout/root tests 验证 CCI 可添加、改 period、数据更新、布局保存恢复及移除，运行相应 tests。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` 内置指标表和 CCI 说明，新增 `.changeset/commodity-channel-index-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 CCI，改 period 并切换周期；确认独立副图、±100 guides 和布局恢复，截图存入本 change 并记录结果。
  - 用内存适配器添加 CCI 并设置 period 10；5m 图显示 CCI 81.56，1h 切换后显示 130.03。保存布局、移除指标后恢复布局，period 10 和 CCI 副图均恢复；最后回到默认 DEMO。截图：`cci-playground.png`、`cci-hourly.png`、`cci-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate commodity-channel-index-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、808 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验有效；全量 specs 3/3 通过（4 条既有长文本提示）；`git diff --check` 和 `pnpm format:check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
