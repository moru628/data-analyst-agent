# Olist 电商数据字典与分析口径

> 文档类型：数据说明 / RAG 知识库 版本：1.0 适用范围：Brazilian
> E-Commerce Public Dataset by Olist 真实性说明：表名和主要字段基于公开
> Olist 数据集；业务指标口径为本演示项目建议方案，并非 Olist
> 官方财务口径。

## 1. 数据集概述

Olist
数据集包含巴西电商订单、买家、卖家、商品、订单明细、支付、评价和地理位置等信息。样本覆盖的历史时期约为
2016---2018 年。不同表的时间覆盖范围可能不同，应以实际 SQL 结果为准。

此数据集适合分析销售趋势、订单金额、地区差异、商品类别、履约时效和客户满意度。

## 2. 主要数据表

### 2.1 orders（订单主表）

-   `order_id`：订单唯一标识。
-   `customer_id`：关联 customers 表的客户记录。
-   `order_status`：订单状态，例如 delivered、shipped、canceled。
-   `order_purchase_timestamp`：下单时间。
-   `order_approved_at`：订单审批/确认时间。
-   `order_delivered_carrier_date`：交付承运方的时间。
-   `order_delivered_customer_date`：实际送达客户时间。
-   `order_estimated_delivery_date`：预计送达日期。

### 2.2 order_items（订单商品明细）

-   `order_id`：关联订单。
-   `order_item_id`：订单内的明细序号；一个订单可能有多个商品明细。
-   `product_id`：商品标识。
-   `seller_id`：卖家标识。
-   `price`：商品明细售价。
-   `freight_value`：该明细的运费。
-   `shipping_limit_date`：卖家发货时限字段。

### 2.3 payments（支付记录）

-   `order_id`：关联订单。
-   `payment_sequential`：同一订单的支付记录序号。
-   `payment_type`：支付方式。
-   `payment_installments`：分期数。
-   `payment_value`：该支付记录的金额。

### 2.4 reviews（评价）

-   `review_id`：评价标识；不要假设一定与订单一一对应。
-   `order_id`：关联订单。
-   `review_score`：1 至 5 分。
-   `review_comment_title`、`review_comment_message`：评价文本（可能为空）。
-   `review_creation_date`：评价创建时间。

### 2.5 customers（客户）

-   `customer_id`：订单对应的客户记录 ID。
-   `customer_unique_id`：用于识别跨订单的同一客户。
-   `customer_city`、`customer_state`：客户所在城市和州。

### 2.6 products（商品）

-   `product_id`：商品标识。
-   `product_category_name`：商品类别，可能为空。
-   还包含重量、尺寸等商品属性。

### 2.7 sellers（卖家）

-   `seller_id`：卖家标识。
-   `seller_city`、`seller_state`：卖家所在城市和州。

### 2.8 product_categories（类别翻译映射）

本演示项目中的表名为 `product_categories`。实际字段应以本地 PostgreSQL
导入结构为准。原始 Olist 数据集中类别翻译文件通常包含
`product_category_name` 与 `product_category_name_english`。

### 2.9 geolocation（地理位置）

包含邮编前缀、经纬度、城市、州等信息；同一邮编前缀可能对应多条记录，直接
JOIN 可能导致重复计数。

## 3. 本项目建议的分析指标口径

以下口径属于项目约定。**最终应以实际 SQL
实现为准，不得仅根据本文档推断当前代码已经采用该口径。**

### 3.1 订单数（Total Orders）

建议按去重后的 `order_id` 统计。必须说明是否排除 canceled、unavailable
等状态。

### 3.2 商品销售额（Item Revenue）

建议对符合筛选条件的 `order_items.price` 求和。默认不包含
`freight_value`，也不等同于平台净收入或财务确认收入。

### 3.3 平均订单金额（AOV）

建议定义为
`商品销售额 / 去重订单数`。分母和分子必须使用一致的订单筛选条件。

### 3.4 支付总额（Payment Volume）

建议对 `payments.payment_value`
求和。注意一个订单可能对应多笔支付；支付总额不应与商品售价简单等同。

### 3.5 平均评价分（Average Review Score）

对有效 `review_score`
计算平均值。需要说明统计的是评价条数还是去重订单数。

### 3.6 月度销售趋势

建议以 `orders.order_purchase_timestamp` 作为下单月份，并与
`order_items` 关联。时间筛选采用清晰的起止边界，避免日期末尾遗漏。

## 4. JOIN 注意事项

-   `orders` 与 `order_items` 通常是一对多；直接 COUNT(\*)
    会重复计算订单。
-   `orders` 与 `payments` 也可能是一对多；同时 JOIN order_items 和
    payments 容易造成乘法式重复，金额可能被放大。
-   `orders` 与 `reviews` 不应盲目假设一对一。
-   计算商品类别销售额时，建议从订单明细出发，再关联 products
    和类别映射。
-   涉及州/市的分析必须明确采用买家地址还是卖家地址。

## 5. RAG 与 SQL 的职责边界

-   查询"2018 年 3 月实际销售额是多少"：调用 SQL Tool。
-   查询"AOV 的定义是什么"：优先检索本数据字典。
-   查询"按项目口径计算 2018 年 AOV"：先检索口径，再调用 SQL
    Tool；若现有工具口径不同，应明确告知或新增符合口径的工具。
-   文档不是实时数据库，不应用本文档中的说明替代 SQL 计算结果。

## 6. 可测试问题

1.  `orders` 和 `order_items` 为什么不能直接用 COUNT(\*) 计算订单数？
2.  平均订单金额 AOV 的定义是什么？
3.  商品销售额和支付总额有什么区别？
4.  为什么同时关联 payments 与 order_items 时可能重复计算金额？
5.  2018 年第一季度的 AOV 是多少？请说明统计口径。
