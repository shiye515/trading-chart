# Spec Delta

## ADDED Requirements

### Requirement: 绘图对象撤销与重做

`TradingChart` SHALL 为已提交的绘图对象变更维护当前图表实例内的 Undo/Redo 历史。Undo SHALL 恢复上一绘图快照及选择状态；Redo SHALL 恢复下一快照。创建、删除、清除全部、单对象锁定/隐藏、锚点或主体移动、Fib 级别保存 SHALL 各形成一个历史步骤；一次拖动手势 SHALL 最多形成一个步骤。预览、仅选择、工具切换、全局锁定/隐藏和平移缩放 SHALL 不形成历史步骤。

#### Scenario: 撤销和重做创建
- **WHEN** 创建一个水平线后先 Undo 再 Redo
- **THEN** Undo 移除该对象并清除其选择，Redo 恢复同一对象及其锚点

#### Scenario: 拖动作为一个步骤
- **WHEN** 在一次指针拖动中多次移动选中的 Fib 主体后 Undo
- **THEN** 整个拖动只撤销为拖动前位置，两个时间锚点和所有级别配置均恢复

#### Scenario: 绘图属性变更
- **WHEN** 在对象树修改单对象锁定、显隐或 Fib 级别后 Undo
- **THEN** 只恢复最近一次对象变更，其他绘图对象保持不变

### Requirement: 绘图历史容量与边界

每个图表实例 SHALL 在内存中最多保留 50 个绘图历史步骤。Undo 后发生新的可记录变更 SHALL 清空 Redo 分支。品种/数据源切换或加载布局 SHALL 清空两栈；历史不得跨图表实例、品种或数据源恢复。Undo/Redo SHALL 只改变绘图对象与选择状态，并保留当前视野、周期、价格轴、样式、主题、指标及全局绘图模式。

#### Scenario: 新操作清除 Redo 分支
- **WHEN** 连续创建 A、B，Undo 后再创建 C
- **THEN** Redo 不再恢复 B，当前对象为 A 与 C

#### Scenario: 切换来源清空历史
- **WHEN** 在一个品种创建绘图后切换品种或数据源
- **THEN** 旧绘图消失且 Undo/Redo 不恢复旧来源对象

#### Scenario: 历史容量
- **WHEN** 连续产生 51 个可记录变更后 Undo 50 次
- **THEN** 只能回退最近 50 个变更，最早变更不再可撤销

### Requirement: Undo/Redo 控件与快捷键

顶栏 Undo 和 Redo SHALL 在对应历史栈非空时可用，空栈时不可用并提供明确提示。Mac 上 Command+Z SHALL 撤销，Command+Shift+Z SHALL 重做；其他平台 Ctrl+Z SHALL 撤销，Ctrl+Y 或 Ctrl+Shift+Z SHALL 重做。焦点位于可编辑控件或模态对话框打开时，快捷键 SHALL 不改变图表历史。

#### Scenario: 空历史控件状态
- **WHEN** 图表没有绘图历史
- **THEN** Undo 和 Redo 均不可用并分别说明没有可撤销或可重做操作

#### Scenario: 快捷键应用于图表
- **WHEN** 图表有可撤销绘图且焦点不在编辑控件、没有模态对话框时按平台 Undo 快捷键
- **THEN** 绘图恢复到前一历史状态

#### Scenario: 快捷键不干扰输入
- **WHEN** 对话框输入框获得焦点时按 Ctrl/Cmd+Z
- **THEN** 输入控件按浏览器文本编辑行为处理，图表绘图历史不变
