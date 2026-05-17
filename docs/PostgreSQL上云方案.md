# Putong PostgreSQL 上云方案

## 目标

把当前 `putong` 项目的 PostgreSQL 从本地开发环境迁移到云上数据库，并让云托管服务使用云数据库。

## 当前本地开发连接

见 [backend/.env.example](/Users/zhongyike/WeChatProjects/putong/backend/.env.example)：

```env
DATABASE_URL=postgresql://postgres:postgres123@localhost:5433/putong
```

## 云上目标

建议：

- 使用腾讯云 PostgreSQL
- 与微信云托管同地域
- 创建独立数据库 `putong`
- 创建业务账号 `putong_user`

## 方案 A：空库初始化

适合云库为空、准备一次性导入结构和数据。

### 1. 导入表结构

按顺序执行：

```text
docs/schema.sql
docs/inventory-upgrade.sql
docs/rider-upgrade.sql
docs/order-delivered-upgrade.sql
```

### 2. 导入数据

如果本地已有完整数据，可执行：

```bash
LOCAL_DB_URL='postgresql://postgres:postgres123@127.0.0.1:5433/putong'
CLOUD_DB_URL='postgresql://putong_user:密码@云数据库地址:5432/putong'

pg_dump --data-only --column-inserts "$LOCAL_DB_URL" > putong-data.sql
psql "$CLOUD_DB_URL" < putong-data.sql
```

## 方案 B：只导商品基础数据

如果你当前只想尽快跑通商品和下单链路，先导这几张：

- `product_categories`
- `products`
- `product_skus`
- `service_order_types`

示例：

```bash
pg_dump --data-only --column-inserts --table=product_categories "$LOCAL_DB_URL" > product_categories.sql
pg_dump --data-only --column-inserts --table=products "$LOCAL_DB_URL" > products.sql
pg_dump --data-only --column-inserts --table=product_skus "$LOCAL_DB_URL" > product_skus.sql
pg_dump --data-only --column-inserts --table=service_order_types "$LOCAL_DB_URL" > service_order_types.sql

psql "$CLOUD_DB_URL" < product_categories.sql
psql "$CLOUD_DB_URL" < products.sql
psql "$CLOUD_DB_URL" < product_skus.sql
psql "$CLOUD_DB_URL" < service_order_types.sql
```

## 导入后检查

```sql
select count(*) from product_categories;
select count(*) from products;
select count(*) from product_skus;
select count(*) from users;
select count(*) from orders;
```

## 云托管切换

数据准备好后，把云托管环境变量改成云库：

```env
DATABASE_URL=postgresql://putong_user:密码@云数据库地址:5432/putong
```

然后重新部署后端服务。

## 风险点

- 云库与云托管不在同地域
- 先导了测试订单和测试支付数据到正式环境
- 忘记执行增量 SQL
- 导入后没有检查外键依赖和基础字典表
