# Spec Delta

## MODIFIED Requirements

### Requirement: 后续阶段才可用的控件

对比、指标模板、形态、预测测量、标注、图标、测量和放大 SHALL 继续为不可用控件。Timezone 与 Session 入口在有可选择时区/有效 session 时 SHALL 可用；缺少有效 session 时 Session 入口显示 All hours 且不可用。光标选择、趋势/水平线/射线/矩形/Fibonacci retracement 绘图、磁吸、保持绘图模式、锁定、隐藏、清除和对象树 SHALL 按绘图规则可用。撤销和重做 SHALL 在未实现历史记录时保持不可用。Quick Search SHALL 可用；Save chart layout 与 Chart layouts 按布局存储可用性决定状态；Snapshot 按 Canvas PNG 导出能力决定状态。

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
- **WHEN** 点击对比或任一尚未接入的工具
- **THEN** 图表状态不变，控件带不可用提示

#### Scenario: 指标选择器空状态
- **WHEN** 搜索没有匹配的已注册指标定义
- **THEN** 显示无可用指标的提示，不添加指标且图表保持不变

#### Scenario: 对象树空状态
- **WHEN** 打开对象树且图表没有绘图对象
- **THEN** 面板显示空状态，图表保持不变

#### Scenario: 清除控件空状态
- **WHEN** 图表没有任何绘图对象
- **THEN** 清除全部绘图按钮不可用；光标、所有已实现绘图工具、磁吸、锁定、隐藏及对象树按钮可用

#### Scenario: 布局存储不可用
- **WHEN** `layoutStorage` 为 `null`，或未提供自定义适配器且浏览器本地存储不可用
- **THEN** Save chart layout 与 Chart layouts 带有不可用状态，且不会读写浏览器存储

#### Scenario: Canvas PNG 导出不可用
- **WHEN** 运行环境不支持 Canvas PNG 导出
- **THEN** Snapshot 按钮带有不可用提示

#### Scenario: Fibonacci retracement 工具可用
- **WHEN** 渲染 `TradingChart`
- **THEN** Fibonacci retracement 按钮可用；其他尚未实现的绘图工具仍带不可用提示

### Requirement: 左侧工具栏

绘图区左侧 SHALL 有宽 52px 的工具栏，原有按钮分组顺序保持不变。Cursor 进入选择模式；趋势线入口打开趋势线、水平线和射线菜单；Fibonacci retracement 按钮直接选择两锚点回撤工具；几何形状入口打开矩形菜单；尚未实现的绘图工具保持不可用。对象树固定在底部。工具栏状态 SHALL 与绘图对象、磁吸、保持绘图模式、锁定全部、隐藏全部和清除全部状态同步。工具栏收起及重开 SHALL 保留对象和模式。

#### Scenario: 工具栏结构
- **WHEN** 渲染 `TradingChart`
- **THEN** 左侧工具栏按原有顺序显示，Cursor、趋势/水平线/射线、Fibonacci retracement、矩形和对象树可用，其余未实现工具不可用

#### Scenario: 收起与展开
- **WHEN** 激活收起按钮后再次激活展开按钮
- **THEN** 工具栏先不再渲染，再次激活后恢复

#### Scenario: 打开对象树
- **WHEN** 激活对象树
- **THEN** 打开对象树对话框；无对象时显示空状态

#### Scenario: 选择绘图类型
- **WHEN** 激活趋势线入口并选择 Ray
- **THEN** 菜单关闭，Ray 模式成为活动工具并显示激活状态

#### Scenario: 选择 Fibonacci retracement
- **WHEN** 激活 Fibonacci retracement 按钮
- **THEN** 回撤工具成为活动工具并显示激活状态，且不立即创建绘图对象

#### Scenario: 光标选择模式
- **WHEN** 绘图模式中激活 Cursor
- **THEN** 结束尚未提交的预览并进入选择模式，不改变已创建对象

#### Scenario: 工具栏收起与重开
- **WHEN** 收起后再次展开工具栏
- **THEN** 已保存对象、锁定/隐藏状态和当前绘图模式保持不变

### Requirement: 绘图对象坐标与生命周期

每个实例的绘图对象 SHALL 由唯一 id、类型、UTC 时间锚点、原始价格锚点、样式及可见/锁定状态组成；Fibonacci retracement 另 SHALL 保存最多 24 个级别配置。坐标在当前价格轴模式中输入并反变换为原始价格保存；缩放、平移、周期切换、图表样式和价格轴模式变化 SHALL 保持锚点对应的时间与价格，并按当前价格轴重新绘制派生级别。级别配置 SHALL 随其绘图对象持久化。数据源或品种切换 SHALL 清除对象，主题变化 SHALL 保留对象。

#### Scenario: 坐标跨视图保留
- **WHEN** 在某时间和价格画趋势线后切换周期、主题及对数轴
- **THEN** 锚点仍对应同一 UTC 时间和原始价格

#### Scenario: Fibonacci 配置随对象保留
- **WHEN** 编辑 Fibonacci retracement 的级别后缩放、切换价格轴模式或主题
- **THEN** 锚点与级别设置保持不变，回撤线按当前价格轴重新绘制

#### Scenario: 品种切换清除
- **WHEN** 切换到另一 symbol 或数据源
- **THEN** 原品种绘图不显示在新图表中

## ADDED Requirements

### Requirement: Fibonacci retracement 创建与预览

Fibonacci retracement SHALL 由两个时间/价格锚点确定。第一次激活后显示随指针更新的预览；第二次激活确认对象；Escape SHALL 取消预览且不创建对象。绘图激活不得误触发图表平移。

#### Scenario: 创建回撤线
- **WHEN** 选择 Fibonacci retracement，在主窗格放置首个锚点并移动指针，再放置第二个锚点
- **THEN** 第二次激活前显示预览，确认后创建一个 Fibonacci retracement 对象

#### Scenario: 取消回撤预览
- **WHEN** 放置首锚点后按 Escape
- **THEN** 预览消失且对象列表不增加

### Requirement: Fibonacci level geometry

默认可见级别 SHALL 为 `0`、`0.236`、`0.382`、`0.5`、`0.618`、`0.786` 和 `1`。系数 `0` 对应第二锚点，系数 `1` 对应第一锚点；每级 SHALL 在两锚点时间范围间绘制水平线，并显示级别百分比和对应价格，用户标签文本与读数一同显示。常规、百分比及指数化价格模式按线性价格比例计算；对数模式在对数价格坐标中计算。负系数或大于 `1` 的系数 SHALL 按同一规则外推。

#### Scenario: 默认级别位置
- **WHEN** 第一锚点价格为 100、第二锚点价格为 80，且使用线性价格模式
- **THEN** `0`、`0.5` 和 `1` 级分别位于 80、90 和 100，其余默认级别按比例位于两锚点之间

#### Scenario: 对数模式级别
- **WHEN** 对数价格轴上的两个正价格锚点为 100 与 25
- **THEN** `0.5` 级价格为 50，轴模式变化不移动两个原始价格锚点

#### Scenario: 外部级别
- **WHEN** 配置系数为 `-0.236` 或 `1.618`
- **THEN** 对应水平线按锚点差值向区间外延伸

### Requirement: Fibonacci levels 配置

每个 Fibonacci retracement SHALL 支持最多 24 个级别。每级可独立编辑有限数值系数、显隐状态、标签文本和颜色；标签为空时显示默认比例标签，颜色为空时继承对象样式色。新增、编辑、删除或恢复默认级别 SHALL 只影响当前对象。超出容量或无效输入 SHALL 不应用，并保留上一次合法配置。

#### Scenario: 编辑单个级别
- **WHEN** 修改某一级的系数、标签、颜色或显隐
- **THEN** 只有当前级别和当前 Fibonacci 对象更新，其他级别及绘图对象不变

#### Scenario: 级别容量与无效值
- **WHEN** 已配置 24 个级别后再添加，或提交 NaN、Infinity 系数
- **THEN** 不增加或应用无效级别，现有配置保持不变

### Requirement: Fibonacci levels editor

Fibonacci retracement 的对象树项 SHALL 提供 Settings 操作。该操作 SHALL 在现有 Object tree 对话框内显示可访问的级别编辑区域，不得打开嵌套模态对话框。编辑区域 SHALL 提供 24 个以内级别的增删、系数、显隐、标签和颜色编辑，以及恢复默认操作。保存 SHALL 应用当前合法值；取消或关闭对象树 SHALL 丢弃未保存改动。

#### Scenario: 从对象树打开级别编辑器
- **WHEN** 激活 Fibonacci retracement 对象的 Settings
- **THEN** Object tree 中显示名为 Fibonacci retracement settings 的可访问级别编辑区域并列出该对象当前级别

#### Scenario: 保存或取消级别编辑
- **WHEN** 修改级别后保存，或取消编辑并关闭 Object tree
- **THEN** 保存时应用合法配置；取消时丢弃未保存修改，焦点留在 Object tree 的有效入口

### Requirement: Fibonacci 命中和对象管理

对象树 SHALL 将该对象显示为 Fibonacci retracement。选择模式 SHALL 命中可见级别线和两个锚点手柄；级别线命中选择整个对象，拖动主体移动两个时间/价格锚点，拖动手柄只修改对应锚点。锁定对象不得移动，隐藏对象及不可见级别不得参与绘制或命中；删除、隐藏全部和清除全部 SHALL 同步更新对象树。

#### Scenario: 命中级别线和移动主体
- **WHEN** 选中一个可见级别线并拖动对象主体
- **THEN** Fibonacci retracement 被选中且两个锚点一起移动，级别配置保持不变

#### Scenario: 隐藏级别不命中
- **WHEN** 将某一级设为不可见并在其原位置点击
- **THEN** 该级别不绘制且不单独响应命中

#### Scenario: 锁定和隐藏对象
- **WHEN** 锁定或隐藏一个 Fibonacci retracement 后尝试拖动其级别线
- **THEN** 锚点与级别设置不变，隐藏对象不可命中

### Requirement: Fibonacci 配置的布局持久化

显式保存图表布局 SHALL 保存每个 Fibonacci retracement 的锚点、级别系数、可见状态、标签和颜色；加载布局 SHALL 恢复相同配置。没有 Fib 对象级别配置时 SHALL 使用默认级别；含无效级别数据的布局 SHALL 失败并保留当前图表状态。

#### Scenario: 保存并恢复自定义级别
- **WHEN** 保存含有自定义 Fibonacci 级别的布局，随后加载该布局
- **THEN** 锚点及每级系数、显隐、标签和颜色恢复为保存值

#### Scenario: 旧版布局兼容
- **WHEN** 加载只包含趋势线、水平线、射线或矩形的既有布局
- **THEN** 所有既有绘图配置照常恢复，且不会创建 Fibonacci 对象

#### Scenario: 缺省级别配置
- **WHEN** 加载一个没有 Fib level 数组的 Fibonacci retracement 对象
- **THEN** 对象使用规范定义的默认级别，其他布局状态照常恢复

#### Scenario: 无效级别配置
- **WHEN** 布局中的 Fib level 数组超过 24 项或包含非有限系数
- **THEN** 加载失败并保留当前图表状态

### Requirement: Fibonacci retracement Quick Search 命令

Quick Search 的 Drawings 组 SHALL 提供 Fibonacci retracement 命令及 `fib` 别名。选择命令 SHALL 关闭 Quick Search 并切换到该工具，不立即创建对象。

#### Scenario: Quick Search 选择 Fibonacci retracement
- **WHEN** 搜索 `fib` 并选择 Fibonacci retracement
- **THEN** Quick Search 关闭，回撤工具成为活动工具且图表中不创建对象
