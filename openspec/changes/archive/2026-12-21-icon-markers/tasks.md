# Tasks

## 1. Marker data model

- [x] 1.1 在 `drawings/types.ts` 加入 Star、Flag、Circle、Arrow marker 类型；更新 `layoutState.ts` 允许单锚点且拒绝其他无效类型，更新 `layoutState.test.ts` 覆盖四种类型 round trip、旧布局和错误锚点数，运行 `pnpm test layoutState.test.ts`。

## 2. Canvas rendering and hit testing

- [x] 2.1 在 `icons.tsx` 添加原生小图标 glyph；在 `drawings/renderer.ts` 绘制四种 18px Canvas vector marker，在 `drawings/hitTest.ts` 增加 marker body hit box；更新 `renderer.test.ts` 与 `hitTest.test.ts` 覆盖渲染、锚点和 body 命中，运行对应 tests。

## 3. Icons menu and chart interaction

- [x] 3.1 在 `DrawingToolMenu.tsx` 增加 Icons group 并启用 `LeftToolbar.tsx` 入口；更新 `DrawingToolMenu.test.tsx`、`LeftToolbar.test.tsx` 覆盖菜单及激活态，运行对应 tests。
- [x] 3.2 在 `TradingChart.tsx` 接入单击放置、Stay in drawing mode、对象树/拖动/Undo/Redo 和布局序列化；更新 `TradingChart.test.tsx` 覆盖四种标记、视野不变、重复放置、历史/布局和品种切换清理，运行对应 tests。

## 4. Documentation and versioning

- [x] 4.1 更新 `README.md` Icons marker 用法，新增 `.changeset/icon-markers.md` minor changeset，运行 `pnpm format:check`。

## 5. Playground acceptance

- [x] 5.1 在本地 Playground 逐一放置 Star、Flag、Circle、Arrow，检查激活状态、选择移动、Undo/Redo 和布局保存恢复；截图存入本 change 并记录结果。
  - 使用 24x7 synthetic feed 与 `Custom memory adapter`，未写入浏览器 localStorage。Icons 菜单列出四种标记；Stay in drawing mode 关闭时 Star 放置后返回 Cursor，开启后连续放置 Flag 两次。Object tree 列出全部标记；Circle 移动可选中并产生可 Undo/Redo 的历史步骤；保存布局、清空后重载恢复五个标记。页面刷新后恢复默认 DEMO 状态。截图：`icon-marker-star.png`、`icon-markers-all.png`、`icon-markers-moved.png`、`icon-markers-layout.png`。

## 6. Integration verification

- [x] 6.1 运行 `pnpm check` 与 `openspec validate icon-markers --strict`；将 delta 同步到主规范后运行 `openspec validate --specs` 和 `git diff --check`，并将结果记录在本文件。
  - `pnpm check` 全部通过：lint 无 warning/error，格式/typecheck/build 和 package 检查通过。strict change 校验有效；全量 specs 3/3 通过，另有三条非阻断长文本提示；`git diff --check` 和 `pnpm format:check` 通过。GitHub Actions 尚未首次运行，须在首次 push 后确认。
