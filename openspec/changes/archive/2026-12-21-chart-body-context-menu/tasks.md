# Tasks

## 1. Menu behavior

- [x] 1.1 在 `ui/ChartContextMenu.tsx` 用共享 `Menu` 实现菜单、checkbox/disabled 状态和 action callbacks；在 `ChartContextMenu.test.tsx` 验证菜单项、空绘图禁用与键盘关闭。

## 2. Chart integration

- [x] 2.1 在 `TradingChart.tsx` 仅对 plot-area 右键打开菜单并让价格轴菜单优先；实现 reset/Text/Object Tree/Settings/hide/remove actions，并在 `TradingChart.test.tsx` 验证浏览器菜单抑制、各 action、空绘图和轴菜单兼容。

## 3. Documentation and package

- [x] 3.1 更新 README 鼠标右键行为，新增 `.changeset/chart-body-context-menu.md` patch changeset，运行 `pnpm format:check` 与 `pnpm test:package`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 价格绘图区右键，使用菜单重置视野、打开 Object Tree/Settings、切换绘图隐藏并移除对象；保存截图并恢复默认 DEMO。
  - 菜单在 plot 右键后于指针附近打开；Reset、Object Tree、Settings、Add text note、Hide all drawings 和 Remove all drawings 可用；隐藏状态显示 checked，移除后 Object tree 回到空状态。最后回到默认 24x7 DEMO。截图：`chart-context-menu.png`、`chart-context-menu-hidden.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate chart-body-context-menu --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：77 个测试文件、995 个 unit tests 和 10 个 package tests；lint 零警告，typecheck、coverage、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（6 条既有长文本提示）；`pnpm format:check` 和 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
