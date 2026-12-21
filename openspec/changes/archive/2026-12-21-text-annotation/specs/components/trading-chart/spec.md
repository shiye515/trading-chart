# Spec Delta

## MODIFIED Requirements

### Requirement: 后续阶段才可用的控件
Patterns、Prediction and measurement tools 和 Icons SHALL 保持不可用。Annotation tools SHALL 可用并提供 Text 注释工具。Save chart layout 与 Chart layouts SHALL 在布局存储可用时可用，否则禁用并提示；Quick search SHALL 可用；Snapshot SHALL 打开菜单，菜单操作按当前浏览器能力启用或禁用。Fibonacci SHALL 可用；Undo/Redo SHALL 在对应绘图历史可用时启用，否则禁用并提示。Compare 在有可用 Datafeed 且未传入静态 `data` 时 SHALL 可用，其他情况不可用并提供提示；Indicator templates 按模板存储可用性启用；Measure 在静态数据与 Datafeed 图表中均可用；Zoom in 在价格绘图区可用。Timezone 与 Session 入口依可选择时区或有效 session 可用；光标、绘图、磁吸、保持模式、锁定、隐藏、清除和对象树按本规范对应规则可用。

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
- **WHEN** 点击 Patterns、Prediction and measurement tools 或 Icons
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

### Requirement: Text annotation 创建与编辑
Annotation tools 菜单 SHALL 提供 Text 工具。Text 模式下在价格绘图区点击 SHALL 打开可访问的纯文本编辑器；保存非空文字 SHALL 创建一个由单个 UTC 时间和原始价格锚点确定的文字注释。取消或空文字 SHALL 不创建对象并返回 Cursor。文字内容 SHALL 保留换行；不支持富文本或 HTML。

#### Scenario: 创建文字注释
- **WHEN** 选择 Text，在主窗格点击一个时间/价格位置，输入文字并保存
- **THEN** 文字框显示在该锚点，加入绘图对象和撤销历史，且不改变当前时间/价格视野

#### Scenario: 取消或空文字
- **WHEN** 编辑器为空时尝试保存，或在输入后取消
- **THEN** 不创建文字对象，图表状态不变且恢复 Cursor

#### Scenario: 拖动放置与编辑文字
- **WHEN** 选择文字注释并拖动主体，或在 Object tree 选择 Edit text 并保存新内容
- **THEN** 主体拖动只移动 UTC 时间/价格锚点；文字编辑只改变内容而保留锚点

#### Scenario: 锁定、隐藏和移除文字注释
- **WHEN** 对文字注释执行对象树锁定、隐藏或删除
- **THEN** 注释遵守现有绘图对象状态规则并与 Object tree 同步

#### Scenario: 文字注释布局与历史
- **WHEN** 保存/加载布局或对文字注释执行 Undo/Redo
- **THEN** 布局恢复文字内容、锚点和对象状态；Undo/Redo 恢复对应的创建或编辑；模板内容不写入行情数据

#### Scenario: 文字注释随品种生命周期清理
- **WHEN** 切换品种或数据源
- **THEN** 当前图表实例的文字注释按既有绘图生命周期清除
