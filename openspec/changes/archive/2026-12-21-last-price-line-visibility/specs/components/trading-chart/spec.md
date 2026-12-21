# Spec Delta

## MODIFIED Requirements

### Requirement: 价格模式与读数
四种模式 SHALL 互斥。常规按价格线性定位，对数按等比等距定位，二者标注价格。百分比和指数化到 100 以首根可见显示收盘价为基准，分别显示相对涨跌百分比和价格比值的 100 倍，窗口移动后更新基准。全部样式的刻度、最新价、光标轴标签和图形位置 SHALL 使用同一模式，图例保留显示序列的原单位。最新收盘水平线与其价格轴标签 SHALL 可通过 Scales 设置显示或隐藏，并独立于图例的最新价格读数；该 guide 默认显示。基准非正时两种相对模式不可用，可见定标价格含非正值时对数不可用。当前模式失效时 SHALL 恢复常规自动轴。

#### Scenario: 相对读数
- **WHEN** 首根可见收盘为 80，最新收盘为 100，光标横线经过最新收盘
- **THEN** 百分比模式两处轴标签均为 25%，指数化模式均为 125，图例收盘始终为 100

#### Scenario: 对数间距
- **WHEN** 对数轴显示 10、100、1000 三个价格
- **THEN** 100 位于另两个价格的纵向中点，光标在此读出 100

#### Scenario: 数据边界
- **WHEN** 对数模式下数据变为收盘全为零的折线
- **THEN** 恢复常规自动轴，三种特殊模式不可选，零价居中，清空数据后无价格标签或无效坐标

#### Scenario: 隐藏最新收盘线和轴标签
- **WHEN** 在 Scales 设置关闭 Show last price line
- **THEN** 主图 latest-close guide 和对应轴标签隐藏，图例中的最新价格与涨跌读数仍显示

#### Scenario: 恢复最新收盘线和轴标签
- **WHEN** 在 Scales 设置重新开启 Show last price line
- **THEN** 主图 guide 与轴标签按当前价格模式和最新收盘值重新显示

## ADDED Requirements

### Requirement: Persist last-price line visibility in chart layouts
The latest-price guide visibility SHALL be stored in chart layouts. Layouts that omit the field SHALL load with the guide enabled.

#### Scenario: Save and restore a hidden latest-price guide
- **WHEN** the user hides the guide and saves a chart layout, then loads the layout
- **THEN** the guide and its axis tag remain hidden while legend latest-price values remain available

#### Scenario: Load an older layout
- **WHEN** the user loads a layout saved before last-price-line visibility was supported
- **THEN** the latest-price guide is visible
