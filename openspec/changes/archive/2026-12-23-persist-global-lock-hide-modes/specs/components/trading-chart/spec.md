# Spec Delta

## MODIFIED Requirements

### Requirement: 随 chart layout 持久化全局 Lock all 和 Hide all 状态
每个 chart layout SHALL 分别保存 Lock all 与 Hide all 开关状态，并在加载时恢复。缺少对应字段的旧布局 SHALL 对该开关使用 false。恢复全局开关不得改写绘图对象各自的 locked/hidden 状态。

#### Scenario: 恢复混合的全局模式
- **WHEN** 保存 Lock all 开启、Hide all 关闭的布局，然后切换两个开关并加载该布局
- **THEN** Lock all 恢复为开启，Hide all 恢复为关闭，绘图对象的 locked/hidden 状态保持原值

#### Scenario: 加载缺少全局模式字段的旧布局
- **WHEN** 加载未包含 Lock all 或 Hide all 字段的旧布局
- **THEN** 缺少字段对应的开关为关闭，绘图对象自身状态按布局内容恢复

#### Scenario: 不同布局独立保存全局模式
- **WHEN** 保存两个具有不同 Lock all/Hide all 组合的布局并依次加载
- **THEN** 每个布局恢复各自保存的组合，且不串到其他布局

#### Scenario: 拒绝无效的全局模式字段
- **WHEN** 加载 Lock all 或 Hide all 字段不是布尔值的布局
- **THEN** 布局被拒绝，当前图表状态保持不变
