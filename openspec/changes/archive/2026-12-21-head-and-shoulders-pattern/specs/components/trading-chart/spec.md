# Spec Delta

## MODIFIED Requirements

### Requirement: Triangle pattern drawing
Patterns SHALL provide Triangle and Head and Shoulders tools. Triangle SHALL use exactly three UTC/raw-price anchors, preview as points are placed and render a closed outline after the third point. Head and Shoulders SHALL use exactly five anchors in left shoulder, left neckline, head, right neckline and right shoulder order; its open outline connects the pivots and a dashed neckline connects the two neckline anchors. Both drawings SHALL support anchor editing, whole-object movement, lock, hide, delete, history and layout persistence according to the drawing lifecycle.

#### Scenario: 放置 Triangle pattern
- **WHEN** 选择 Triangle pattern 并在价格绘图区依次点击三个位置
- **THEN** 每次点击后显示预览，第三次点击后创建闭合三角形对象

#### Scenario: 选择并编辑三角形
- **WHEN** 选择 Triangle pattern 对象并拖动一个锚点或对象主体
- **THEN** 对应锚点或全部锚点移动，轮廓随几何位置更新

#### Scenario: 三角形对象生命周期
- **WHEN** 锁定、隐藏、删除、撤销/重做或保存/加载含三角形的布局
- **THEN** 对象遵循绘图生命周期规则，布局保留三个锚点

#### Scenario: 放置 Head and Shoulders
- **WHEN** 选择 Head and Shoulders 并依次点击左肩、左颈线、头部、右颈线和右肩
- **THEN** 每次点击后显示预览，前四次点击不提交，第五次创建包含五个 UTC/raw-price 锚点的对象

#### Scenario: Head and Shoulders outline and neckline
- **WHEN** 已创建 Head and Shoulders 对象
- **THEN** 依次连接五个支点绘制开放轮廓，并以虚线连接第二与第四锚点作为颈线

#### Scenario: Head and Shoulders editing
- **WHEN** 选择 Head and Shoulders 对象并拖动一个支点或对象主体
- **THEN** 对应锚点或全部锚点移动，轮廓和颈线随几何位置更新

#### Scenario: Head and Shoulders lifecycle
- **WHEN** 锁定、隐藏、删除、撤销/重做或保存/加载含 Head and Shoulders 的布局
- **THEN** 对象遵循绘图生命周期规则，布局精确保留五个锚点
