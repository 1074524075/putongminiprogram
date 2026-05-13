# 数据表结构设计

适用范围：当前这套微信小程序本地生活项目，覆盖帮买、跑腿服务、用户中心、地址、订单、客服、优惠活动等核心业务。

推荐数据库：PostgreSQL

设计目标：
- 先支持单商户 / 单站点运营
- 同时兼容后续扩展到多商户、多配送员、多角色后台
- 订单和服务分开建模，避免一张大表塞满所有业务分支

## 1. 核心实体总览

建议至少包含以下 14 张核心表：

1. `users`
2. `user_profiles`
3. `user_addresses`
4. `product_categories`
5. `products`
6. `product_skus`
7. `orders`
8. `order_items`
9. `service_order_types`
10. `service_orders`
11. `coupons`
12. `user_coupons`
13. `support_tickets`
14. `notifications`

如果后面接配送员、后台员工、支付、退款，建议再补：

1. `staff_users`
2. `delivery_workers`
3. `payments`
4. `refunds`
5. `order_status_logs`
6. `service_order_status_logs`

---

## 2. 用户相关

### `users`
微信用户主表，一个微信账号一条记录。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid / bigserial | 主键 |
| wx_openid | varchar(64) | 小程序 openid，唯一 |
| wx_unionid | varchar(64) | unionid，可空 |
| mobile | varchar(20) | 手机号，可空 |
| status | varchar(20) | `active` / `disabled` / `deleted` |
| source | varchar(20) | `wechat_miniprogram` |
| last_login_at | timestamptz | 最后登录时间 |
| created_at | timestamptz | 创建时间 |
| updated_at | timestamptz | 更新时间 |

约束建议：
- unique(`wx_openid`)
- index(`mobile`)
- index(`status`)

### `user_profiles`
用户扩展资料，和认证字段拆开。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid / bigserial | 主键 |
| user_id | uuid / bigint | 关联 `users.id` |
| nickname | varchar(80) | 昵称 |
| avatar_url | text | 头像 |
| gender | smallint | 0未知 1男 2女 |
| city | varchar(50) | 城市 |
| province | varchar(50) | 省份 |
| notes | text | 后台备注 |
| created_at | timestamptz | 创建时间 |
| updated_at | timestamptz | 更新时间 |

约束建议：
- unique(`user_id`)

### `user_addresses`
收货地址表，对应你当前“收货地址编辑页”。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid / bigserial | 主键 |
| user_id | uuid / bigint | 关联 `users.id` |
| contact_name | varchar(50) | 联系人 |
| mobile | varchar(20) | 手机号 |
| region_text | varchar(120) | 城市 / 区域文本 |
| address_detail | varchar(255) | 详细地址 |
| tag | varchar(20) | 家 / 公司 / 学校 / 其他 |
| is_default | boolean | 是否默认地址 |
| latitude | numeric(10, 6) | 纬度，可空 |
| longitude | numeric(10, 6) | 经度，可空 |
| status | varchar(20) | `active` / `deleted` |
| created_at | timestamptz | 创建时间 |
| updated_at | timestamptz | 更新时间 |

索引建议：
- index(`user_id`)
- index(`user_id`, `is_default`)

---

## 3. 商品相关

### `product_categories`
商品分类。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid / bigserial | 主键 |
| name | varchar(50) | 分类名 |
| sort_order | int | 排序值 |
| status | varchar(20) | `enabled` / `disabled` |
| created_at | timestamptz | 创建时间 |
| updated_at | timestamptz | 更新时间 |

### `products`
商品 SPU 表。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid / bigserial | 主键 |
| category_id | uuid / bigint | 关联 `product_categories.id` |
| name | varchar(120) | 商品名 |
| subtitle | varchar(255) | 副标题 |
| cover_url | text | 商品主图 |
| description | text | 商品描述 |
| unit | varchar(20) | 单位，如 份 / 瓶 / 包 |
| status | varchar(20) | `draft` / `on_sale` / `off_sale` |
| sort_order | int | 排序值 |
| created_at | timestamptz | 创建时间 |
| updated_at | timestamptz | 更新时间 |

索引建议：
- index(`category_id`)
- index(`status`)

### `product_skus`
商品 SKU 表，后面做规格就靠这张表。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid / bigserial | 主键 |
| product_id | uuid / bigint | 关联 `products.id` |
| sku_name | varchar(120) | 规格名 |
| price | numeric(10, 2) | 售价 |
| original_price | numeric(10, 2) | 原价，可空 |
| stock | int | 库存 |
| weight | numeric(10, 2) | 重量，可空 |
| status | varchar(20) | `enabled` / `disabled` |
| created_at | timestamptz | 创建时间 |
| updated_at | timestamptz | 更新时间 |

索引建议：
- index(`product_id`)

---

## 4. 帮买订单

### `orders`
帮买主订单表。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid / bigserial | 主键 |
| order_no | varchar(32) | 订单号，唯一 |
| user_id | uuid / bigint | 下单用户 |
| address_id | uuid / bigint | 收货地址 |
| status | varchar(30) | 见下方状态枚举 |
| goods_amount | numeric(10, 2) | 商品金额 |
| delivery_fee | numeric(10, 2) | 配送费 |
| discount_amount | numeric(10, 2) | 优惠金额 |
| payable_amount | numeric(10, 2) | 应付金额 |
| paid_amount | numeric(10, 2) | 实付金额 |
| coupon_id | uuid / bigint | 使用优惠券，可空 |
| remark | varchar(300) | 用户备注 |
| expected_delivery_at | timestamptz | 期望送达时间，可空 |
| paid_at | timestamptz | 支付时间，可空 |
| completed_at | timestamptz | 完成时间，可空 |
| cancelled_at | timestamptz | 取消时间，可空 |
| created_at | timestamptz | 创建时间 |
| updated_at | timestamptz | 更新时间 |

建议状态枚举：
- `pending_payment`
- `paid`
- `accepted`
- `picking`
- `delivering`
- `completed`
- `cancelled`
- `refund_pending`
- `refunded`

索引建议：
- unique(`order_no`)
- index(`user_id`, `created_at`)
- index(`status`)

### `order_items`
帮买订单商品明细。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid / bigserial | 主键 |
| order_id | uuid / bigint | 关联 `orders.id` |
| product_id | uuid / bigint | 商品 id |
| sku_id | uuid / bigint | sku id |
| product_name | varchar(120) | 下单时快照 |
| sku_name | varchar(120) | 下单时快照 |
| unit_price | numeric(10, 2) | 下单单价 |
| quantity | int | 数量 |
| total_amount | numeric(10, 2) | 小计 |
| created_at | timestamptz | 创建时间 |

索引建议：
- index(`order_id`)

---

## 5. 跑腿 / 服务订单

### `service_order_types`
服务类型配置表，方便后台控制是否上线。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid / bigserial | 主键 |
| code | varchar(30) | `express` / `food` / `trash` |
| name | varchar(50) | 帮取快递 / 帮取外卖 / 帮扔垃圾 |
| status | varchar(20) | `enabled` / `disabled` |
| sort_order | int | 排序值 |
| created_at | timestamptz | 创建时间 |
| updated_at | timestamptz | 更新时间 |

### `service_orders`
服务订单主表，对应你现在服务页里的条件表单。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid / bigserial | 主键 |
| order_no | varchar(32) | 订单号，唯一 |
| user_id | uuid / bigint | 下单用户 |
| service_type_code | varchar(30) | `express` / `food` / `trash` |
| community | varchar(255) | 小区地址 |
| building | varchar(120) | 楼栋 / 单元 / 门牌 |
| pickup_point | varchar(255) | 快递驿站 / 柜机位置 |
| pickup_code | varchar(100) | 取件码 |
| dropoff_hint | varchar(255) | 外卖放置位置 |
| order_info | text | 平台与订单信息 |
| trash_type | varchar(255) | 垃圾类型 |
| time_slot | varchar(120) | 上门时间段 |
| contact_phone | varchar(20) | 联系电话 |
| remark | text | 补充备注 |
| status | varchar(30) | 状态枚举 |
| fee_amount | numeric(10, 2) | 服务费 |
| paid_amount | numeric(10, 2) | 实付金额 |
| paid_at | timestamptz | 支付时间 |
| accepted_at | timestamptz | 接单时间 |
| completed_at | timestamptz | 完成时间 |
| cancelled_at | timestamptz | 取消时间 |
| created_at | timestamptz | 创建时间 |
| updated_at | timestamptz | 更新时间 |

建议状态枚举：
- `pending_payment`
- `paid`
- `pending_accept`
- `accepted`
- `processing`
- `completed`
- `cancelled`
- `refund_pending`
- `refunded`

索引建议：
- unique(`order_no`)
- index(`user_id`, `created_at`)
- index(`service_type_code`)
- index(`status`)

---

## 6. 优惠券与活动

### `coupons`
优惠券定义表。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid / bigserial | 主键 |
| name | varchar(100) | 券名 |
| coupon_type | varchar(20) | `cash` / `discount` |
| threshold_amount | numeric(10, 2) | 满减门槛 |
| discount_amount | numeric(10, 2) | 减免金额 |
| discount_rate | numeric(5, 2) | 折扣比例，可空 |
| valid_from | timestamptz | 生效时间 |
| valid_to | timestamptz | 失效时间 |
| total_count | int | 总发行量 |
| per_user_limit | int | 每人限领数 |
| applicable_scope | varchar(30) | `all` / `product` / `service` |
| status | varchar(20) | `enabled` / `disabled` |
| created_at | timestamptz | 创建时间 |
| updated_at | timestamptz | 更新时间 |

### `user_coupons`
用户领券和用券记录。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid / bigserial | 主键 |
| user_id | uuid / bigint | 用户 |
| coupon_id | uuid / bigint | 优惠券 |
| source | varchar(30) | `claimed` / `system_grant` |
| status | varchar(20) | `unused` / `used` / `expired` |
| used_order_id | uuid / bigint | 帮买订单，可空 |
| used_service_order_id | uuid / bigint | 服务订单，可空 |
| received_at | timestamptz | 领取时间 |
| used_at | timestamptz | 使用时间 |
| expired_at | timestamptz | 过期时间 |
| created_at | timestamptz | 创建时间 |

索引建议：
- index(`user_id`, `status`)
- index(`coupon_id`)

---

## 7. 客服与通知

### `support_tickets`
客服工单 / 用户售后 / 异常反馈。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid / bigserial | 主键 |
| ticket_no | varchar(32) | 工单号，唯一 |
| user_id | uuid / bigint | 用户 |
| related_order_id | uuid / bigint | 关联帮买订单，可空 |
| related_service_order_id | uuid / bigint | 关联服务订单，可空 |
| category | varchar(30) | `refund` / `delay` / `damage` / `other` |
| title | varchar(120) | 工单标题 |
| content | text | 问题描述 |
| contact_mobile | varchar(20) | 联系方式 |
| status | varchar(20) | `open` / `processing` / `closed` |
| handled_by | uuid / bigint | 客服人员，可空 |
| created_at | timestamptz | 创建时间 |
| updated_at | timestamptz | 更新时间 |
| closed_at | timestamptz | 关闭时间 |

### `notifications`
站内通知 / 订单通知 / 活动消息。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid / bigserial | 主键 |
| user_id | uuid / bigint | 用户 |
| biz_type | varchar(30) | `order` / `service_order` / `activity` / `system` |
| title | varchar(120) | 标题 |
| content | text | 内容 |
| is_read | boolean | 是否已读 |
| related_order_id | uuid / bigint | 可空 |
| related_service_order_id | uuid / bigint | 可空 |
| created_at | timestamptz | 创建时间 |
| read_at | timestamptz | 阅读时间 |

索引建议：
- index(`user_id`, `is_read`, `created_at`)

---

## 8. 扩展表建议

### `payments`
支付流水表。

建议字段：
- `id`
- `pay_no`
- `biz_type`
- `biz_order_id`
- `user_id`
- `pay_channel`
- `amount`
- `status`
- `third_party_trade_no`
- `paid_at`
- `created_at`
- `updated_at`

### `refunds`
退款表。

建议字段：
- `id`
- `refund_no`
- `biz_type`
- `biz_order_id`
- `user_id`
- `refund_amount`
- `reason`
- `status`
- `applied_at`
- `completed_at`
- `created_at`
- `updated_at`

### `order_status_logs`
帮买订单状态流水。

建议字段：
- `id`
- `order_id`
- `from_status`
- `to_status`
- `operator_type`
- `operator_id`
- `remark`
- `created_at`

### `service_order_status_logs`
服务订单状态流水。

建议字段：
- `id`
- `service_order_id`
- `from_status`
- `to_status`
- `operator_type`
- `operator_id`
- `remark`
- `created_at`

---

## 9. 当前业务最小上线版本

如果你现在要先做 MVP，最少先建这些表：

1. `users`
2. `user_profiles`
3. `user_addresses`
4. `product_categories`
5. `products`
6. `product_skus`
7. `orders`
8. `order_items`
9. `service_order_types`
10. `service_orders`
11. `support_tickets`
12. `notifications`

优惠券、支付、退款可以第二阶段接。

---

## 10. 推荐字段规范

建议统一：

- 主键：`id`
- 创建时间：`created_at`
- 更新时间：`updated_at`
- 状态字段：`status`
- 删除不要真删：优先软删除或状态禁用

推荐通用类型：

- 金额：`numeric(10, 2)`
- 时间：`timestamptz`
- 状态：`varchar(20)` 或 PostgreSQL enum
- 文本备注：`text`

---

## 11. 关系图简述

- 一个 `users` 对应一个 `user_profiles`
- 一个 `users` 对应多个 `user_addresses`
- 一个 `product_categories` 对应多个 `products`
- 一个 `products` 对应多个 `product_skus`
- 一个 `users` 对应多个 `orders`
- 一个 `orders` 对应多个 `order_items`
- 一个 `users` 对应多个 `service_orders`
- 一个 `users` 对应多个 `support_tickets`
- 一个 `users` 对应多个 `notifications`
- 一个 `coupons` 对应多个 `user_coupons`

---

## 12. 下一步建议

基于这份结构，下一步最合适的是：

1. 先输出 PostgreSQL 建表 SQL
2. 再补接口设计文档
3. 最后对接小程序页面字段

如果你要，我下一步可以直接继续帮你生成：

- `schema.sql`
- Prisma `schema.prisma`
- 后端接口清单
