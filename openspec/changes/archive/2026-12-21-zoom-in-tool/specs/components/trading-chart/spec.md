# Spec Delta

## MODIFIED Requirements

### Requirement: 平移与缩放
组件 SHALL 支持在主窗格内水平拖拽平移可见范围，滚轮以指针位置为中心缩放可见 K 线数量，双击恢复默认时间视野。Zoom in SHALL 通过拖拽选区放大主窗格的时间和价格范围。用户平移或缩放时间窗口后，底栏当前高亮的范围标签 SHALL 取消高亮。价格轴上的操作 SHALL 保留时间窗口、周期和范围高亮。光标选择模式中的空白处拖拽 SHALL 平移图表；活动绘图工具的点击与拖动 SHALL 优先创建或编辑绘图，不得误触发平移。

#### Scenario: 拖拽平移
- **WHEN** 在选择模式按住并向左拖动主窗格空白处
- **THEN** 可见范围向更晚的 K 线移动

#### Scenario: 滚轮缩放
- **WHEN** 在主窗格上滚动滚轮
- **THEN** 可见 K 线数量减少或增多，缩放以指针位置为锚点

#### Scenario: 双击复位
- **WHEN** 先平移或缩放，再双击主窗格空白处
- **THEN** 视野复位为默认时间视野（数据末尾约 650 根 K 线）

#### Scenario: 交互取消范围高亮
- **WHEN** 选中范围标签后拖拽或滚轮缩放主窗格空白处
- **THEN** 该范围标签不再高亮

#### Scenario: 绘图拖动不平移图表
- **WHEN** 在绘图工具模式中拖动创建矩形
- **THEN** 添加矩形且横向时间视野不变

#### Scenario: 放大选中区域
- **WHEN** 激活 Zoom in 并在价格绘图区拖动宽、高均至少为 8 CSS 像素的矩形后释放
- **THEN** 可见时间范围与价格范围适配所选区域，当前价格轴模式、轴侧和倒置状态保持不变，范围标签取消高亮，且不创建绘图或历史项

### Requirement: 后续阶段才可用的控件
Patterns、Prediction and measurement tools、Annotation tools 和 Icons SHALL 保持不可用。Save chart layout 与 Chart layouts SHALL 在布局存储可用时可用，否则禁用并提示；Quick search SHALL 可用；Snapshot SHALL 打开菜单，菜单操作按当前浏览器能力启用或禁用。Fibonacci SHALL 可用；Undo/Redo SHALL 在对应绘图历史可用时启用，否则禁用并提示。Compare 在有可用 Datafeed 且未传入静态 `data` 时 SHALL 可用，其他情况不可用并提供提示；Indicator templates 按模板存储可用性启用；Measure 在静态数据与 Datafeed 图表中均可用。Timezone 与 Session 入口依可选择时区或有效 session 可用；光标、绘图、磁吸、保持模式、锁定、隐藏、清除和对象树按本规范对应规则可用。

#### Scenario: 不可用控件
- **WHEN** 点击上述不可用按钮
- **THEN** 图表状态不变，图表样式按钮仍可打开菜单

#### Scenario: 不可用切换控件显示激活态
- **WHEN** 某个切换控件在激活状态下不可用
- **THEN** 该控件同时具有 `aria-disabled="true"` 和 `aria-pressed="true"`，点击后状态不变

#### Scenario: 自动缩放初始激活
- **WHEN** 默认渲染图表
- **THEN** 自动缩放按钮可用且具有 `aria-pressed="true"`

#### Scenario: 尚未实现的控件
- **WHEN** 点击 Patterns、Prediction and measurement tools、Annotation tools 或 Icons
- **THEN** 图表状态不变，控件带不可用提示

#### Scenario: 布局存储不可用
- **WHEN** 图表没有可用的布局存储适配器
- **THEN** Save chart layout 与 Chart layouts 不可用并说明原因

#### Scenario: 指标选择器空状态
- **WHEN** 搜索没有匹配的已注册指标定义
- **THEN** 显示无可用指标的提示，不添加指标且图表保持不变

#### Scenario: 对象树空状态
- **WHEN** 打开对象树且图表没有绘图对象
- **THEN** 面板显示空状态，图表保持不变

#### Scenario: 清除控件空状态
- **WHEN** 图表没有任何绘图对象
- **THEN** 清除全部绘图按钮不可用；光标、绘图、磁吸、锁定、隐藏及对象树按钮可用

## ADDED Requirements

### Requirement: Zoom in 区域选择模式
Zoom in 工具 SHALL 在价格绘图区显示随鼠标或单指拖动更新的矩形预览。有效放大后该工具 SHALL 保持激活，允许连续选择区域；点击或宽、高任一小于 8 CSS 像素的拖动 SHALL 不改变视野。预览不属于绘图对象，且不进入撤销/重做历史或布局。

#### Scenario: 激活并重复放大
- **WHEN** 用户选择 Zoom in 并完成一次有效区域放大
- **THEN** 按钮保持激活，之后仍可拖动选择另一个放大区域

#### Scenario: 取消区域选择
- **WHEN** 有未释放的区域预览时按 Escape，或在 Zoom in 模式选择其他工具
- **THEN** 预览消失，未完成区域不改变视野，Escape 恢复 Cursor

#### Scenario: 触摸缩放冲突
- **WHEN** 单指在 Zoom in 模式拖动预览后开始双指手势
- **THEN** 未释放的区域选择取消，双指手势继续执行常规图表缩放
