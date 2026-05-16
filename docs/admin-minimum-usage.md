# 后台管理端最小使用说明

## 当前已完成

- 后端新增最小后台接口：
  - `GET /api/admin/dashboard`
  - `GET /api/admin/products`
  - `GET /api/admin/orders`
  - `GET /api/admin/service-orders`
- 前端新增静态后台页面：
  - `admin/index.html`
  - `admin/main.js`
  - `admin/styles.css`
- 后端会直接静态托管后台页面。

## 如何使用

1. 启动后端：

```bash
cd /Users/zhongyike/WeChatProjects/miniprogram-1/backend
npm run start:dev
```

2. 打开后台页面：

- 浏览器访问 `http://localhost:3000/admin/`

## 当前能看到什么

- 概览统计
- 最近订单
- 商品列表
- 帮买订单列表
- 服务订单列表

## 当前还没做的

- 管理员登录
- 商品新增/编辑/上下架
- 订单改状态
- 服务单接单/完成
- 搜索、筛选、分页
- 权限控制
