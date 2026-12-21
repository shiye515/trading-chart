# Tasks

## 1. Context-menu integration

- [x] 1.1 在 `TradingChart.tsx` 为 time-axis band 右键打开现有 `TimeScaleMenu` 并让价格轴/plot context menus 优先级明确；在 `TradingChart.test.tsx` 验证菜单触发区域、Reset、Go to date、键盘关闭和触摸兼容。

## 2. Documentation and package

- [x] 2.1 更新 README time-axis context behavior，新增 `.changeset/time-axis-context-menu.md` patch changeset，运行 `pnpm format:check` 与 `pnpm test:package`。

## 3. Playground acceptance

- [x] 3.1 在 Playground 5m 与 1h 时间轴右键，验证菜单定位、Reset 和 Go to date；保存截图并恢复默认 DEMO。
  - 5m 和 1h 时间轴右键都打开 Reset/Go to date 菜单；Reset 清除 5d 范围选择，Go to date 打开对话框。最后恢复默认 24×7 DEMO/5m。截图：`time-axis-menu-5m.png`、`time-axis-menu-1h.png`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate time-axis-context-menu --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：77 个测试文件、1003 个 unit tests 和 10 个 package tests；lint 零警告，typecheck、coverage、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（6 条既有长文本提示）；`pnpm format:check` 和 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
