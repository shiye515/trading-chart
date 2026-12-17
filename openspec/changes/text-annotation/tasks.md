# Tasks

## 1. Text drawing model and rendering

- [x] 1.1 在 `drawings/types.ts` 加入单锚点 `text` drawing object；更新 `layoutState.ts` 校验纯文字内容和一个 UTC time/price anchor，更新 `layoutState.test.ts` 覆盖 round trip、旧布局和无效文字，运行 `pnpm test layoutState.test.ts`。
- [x] 1.2 在 `drawings/renderer.ts` 绘制带背景的换行文字框，在 `drawings/hitTest.ts` 命中文字框区域；更新 `drawings/renderer.test.ts` 与 `drawings/hitTest.test.ts` 覆盖裁切、锚点重投影和主体命中，运行对应 tests。

## 2. Text editor and toolbar

- [x] 2.1 将 `DrawingToolMenu` 扩展为 Annotation tools group，提供 Text 项并启用 `LeftToolbar.tsx` 入口；更新 `DrawingToolMenu.test.tsx`、`LeftToolbar.test.tsx` 覆盖菜单和激活态，运行对应 tests。
- [x] 2.2 新建 `ui/TextAnnotationDialog.tsx`，支持输入、保存、取消和空内容禁用；新建 `TextAnnotationDialog.test.tsx` 覆盖键盘和可访问名称，运行 `pnpm test TextAnnotationDialog.test.tsx`。
- [x] 2.3 在 `ObjectTreeDialog.tsx` 为文字项添加 Edit text 操作；更新 `ObjectTreeDialog.test.tsx` 覆盖保存新内容、取消和焦点/列表状态，运行 `pnpm test ObjectTreeDialog.test.tsx`。

## 3. Chart lifecycle integration

- [x] 3.1 在 `TradingChart.tsx` 接入 Text 工具放置与 `TextAnnotationDialog`；保存时提交单锚点对象，编辑时仅更新文字并记录 history，更新 root tests 覆盖创建、取消、移动、Undo/Redo、布局恢复和品种切换清理，运行对应 tests。

## 4. Documentation and versioning

- [x] 4.1 更新 `README.md` Text annotation 用法，新增 `.changeset/text-annotation.md` minor changeset，运行 `pnpm format:check`。

## 5. Playground acceptance

- [x] 5.1 在本地 Playground 放置文字、编辑内容、移动并保存布局后重载；检查锚点/内容恢复及 Undo/Redo，截图存入本 change 并记录结果。
  - 使用 24x7 synthetic feed 与 `Custom memory adapter`，未写入浏览器 localStorage。成功放置多行文字、从 Object tree 修改、拖动主体、保存布局、移除后重载；重载后文字与 Object tree 编辑内容恢复。Undo/Redo 分别恢复旧/新文字；页面最后刷新回默认 DEMO 状态。截图：`text-annotation-playground.png`、`text-annotation-moved.png`、`text-annotation-layout.png`。

## 6. Integration verification

- [x] 6.1 运行 `pnpm check` 与 `openspec validate text-annotation --strict`；将 delta 同步到主规范后运行 `openspec validate --specs` 和 `git diff --check`，并将结果记录在本文件。
  - `pnpm check` 通过：lint 0 warning/error、格式/typecheck/build 通过，70 个测试文件、690 个单测和 10 个 package tests 通过；publint/attw 无阻断问题（publint 建议补 `engines.node`）。strict change 校验有效；全量 specs 3/3 通过，另有两条非阻断长文本提示；`git diff --check` 和 `pnpm format:check` 通过。GitHub Actions 尚未首次运行，须在首次 push 后确认。
