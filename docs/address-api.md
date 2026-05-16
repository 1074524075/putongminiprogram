# 地址模块接口说明

当前地址模块已经接入 PostgreSQL，可直接联调。

基础前缀：

```text
http://localhost:3000/api
```

说明：
- 目前还没接正式微信登录
- 当前开发阶段会自动用一个开发用户 `dev_putong_user`
- 所以你现在可以直接调接口，不需要 token

---

## 1. 获取地址列表

`GET /api/addresses`

返回示例：

```json
{
  "items": [
    {
      "id": "uuid",
      "contactName": "张三",
      "phone": "13800138000",
      "region": "上海市 浦东新区",
      "detail": "阳光花园 8 栋 302",
      "tag": "家",
      "isDefault": true,
      "latitude": null,
      "longitude": null,
      "createdAt": "2026-05-13T07:00:00.000Z",
      "updatedAt": "2026-05-13T07:00:00.000Z"
    }
  ]
}
```

---

## 2. 新增地址

`POST /api/addresses`

请求体示例：

```json
{
  "contactName": "张三",
  "mobile": "13800138000",
  "regionText": "上海市 浦东新区",
  "addressDetail": "阳光花园 8 栋 302",
  "tag": "家",
  "isDefault": true
}
```

返回示例：

```json
{
  "item": {
    "id": "uuid",
    "contactName": "张三",
    "phone": "13800138000",
    "region": "上海市 浦东新区",
    "detail": "阳光花园 8 栋 302",
    "tag": "家",
    "isDefault": true,
    "latitude": null,
    "longitude": null,
    "createdAt": "2026-05-13T07:00:00.000Z",
    "updatedAt": "2026-05-13T07:00:00.000Z"
  }
}
```

---

## 3. 修改地址

`PATCH /api/addresses/:id`

请求体示例：

```json
{
  "contactName": "李四",
  "mobile": "13900139000",
  "regionText": "上海市 闵行区",
  "addressDetail": "春申景城 18 号 701",
  "tag": "公司",
  "isDefault": false
}
```

---

## 4. 设为默认地址

`PATCH /api/addresses/:id/default`

返回示例：

```json
{
  "success": true,
  "id": "uuid"
}
```

---

## 5. 删除地址

`DELETE /api/addresses/:id`

当前为软删除，不会物理删库。

返回示例：

```json
{
  "success": true,
  "id": "uuid"
}
```
