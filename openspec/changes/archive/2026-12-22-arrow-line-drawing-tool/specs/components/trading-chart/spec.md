# Spec Delta

## ADDED Requirements

### Requirement: Arrow line placement
Line drawing tools and Quick Search SHALL provide Arrow line, distinct from the one-point Arrow marker in Icons. 两个相距至少 2 CSS px 的 UTC/原始价格锚点 SHALL 定义箭线起点和箭头尖端。首点之后，预览 SHALL 跟随指针；第二点 SHALL 提交箭头指向第二锚点的线段，且不改变图表视野。

#### Scenario: 放置 Arrow line
- **WHEN** 选择 Arrow line，依次放置起点和箭头尖端
- **THEN** 创建箭头朝向第二锚点的持久线段，除非开启 Stay in drawing mode，否则返回 Cursor

#### Scenario: 取消 Arrow line 预览
- **WHEN** 放置首点后、放置箭头尖端前按 Escape
- **THEN** 预览消失，不创建 Arrow line 对象或历史步骤

#### Scenario: 忽略重合的 Arrow line 锚点
- **WHEN** 确认的箭头尖端距离起点小于 2 CSS px
- **THEN** 不创建 Arrow line 对象或历史步骤

### Requirement: Arrow line editing and lifecycle
已提交的 Arrow line SHALL 支持整体移动或分别编辑两个端点；箭头尖端 SHALL 保持在第二锚点。对象 SHALL 遵守现有选择、锁定/隐藏、删除、Undo/Redo、布局持久化和品种/数据源清理行为。

#### Scenario: 编辑 Arrow line 方向
- **WHEN** 拖动任一端点或线段主体
- **THEN** 箭线和箭头跟随更新后的原始价格/时间锚点

#### Scenario: 持久化和清理 Arrow line
- **WHEN** 保存/加载布局、Undo/Redo 变更或切换品种/数据源
- **THEN** 两个锚点和箭头方向在历史/布局中保留，切换来源时与图表本地绘图一起清除
