# Spec Delta

## ADDED Requirements

### Requirement: 将 Stay in drawing mode 随 chart layout 保存
每个 chart layout SHALL 保存 Stay in drawing mode 的开关状态，并在加载时恢复。缺少该字段的旧布局 SHALL 恢复为关闭。加载布局 SHALL 不恢复当前激活的绘图工具；开关恢复后，用户选中工具并完成绘图时，工具 SHALL 按已恢复的开关状态决定继续激活或返回 Cursor。

#### Scenario: 恢复开启状态
- **WHEN** 保存开启 Stay in drawing mode 的布局、关闭该选项后再加载布局，并选择工具完成一次绘图
- **THEN** 开关恢复为开启，工具完成绘图后继续保持激活

#### Scenario: 恢复关闭状态
- **WHEN** 保存关闭 Stay in drawing mode 的布局、开启该选项后再加载布局，并选择工具完成一次绘图
- **THEN** 开关恢复为关闭，工具完成绘图后返回 Cursor

#### Scenario: 加载缺少该字段的旧布局
- **WHEN** 加载未包含 Stay in drawing mode 字段的旧布局
- **THEN** 该选项为关闭，绘图工具完成对象后返回 Cursor

#### Scenario: 不同布局独立保存该选项
- **WHEN** 分别保存开启和关闭该选项的两个布局并依次加载
- **THEN** 每个布局恢复各自保存的开关状态

#### Scenario: 拒绝无效的已保存值
- **WHEN** 加载 Stay in drawing mode 字段不是布尔值的布局
- **THEN** 布局被拒绝，当前图表状态保持不变
