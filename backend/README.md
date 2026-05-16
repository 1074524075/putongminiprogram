# Backend

当前后端骨架采用：

- NestJS
- PostgreSQL
- Prisma

## 当前已规划的第一批模块

1. `auth`
2. `users`
3. `addresses`
4. `database`
5. `health`

## 你当前本机环境检查结果

已可用：

- `node v24.14.1`
- `npm 11.11.0`
- `pnpm 10.33.0`

说明：

- 运行后端项目本机环境是够的
- 但安装依赖需要联网
- 当前会话里访问 npm registry 失败，后续需要允许联网安装依赖

## 第一步：安装依赖

在 `backend/` 目录执行：

```bash
npm install
```

或：

```bash
pnpm install
```

## 第二步：配置环境变量

复制：

```bash
cp .env.example .env
```

然后确认：

```env
DATABASE_URL=postgresql://postgres:postgres123@localhost:5433/putong
```

如果你的小程序 AppID 和密钥后续接入，再补：

- `WECHAT_APP_ID`
- `WECHAT_APP_SECRET`

## 第三步：后续建议动作

1. 安装依赖
2. 初始化 Prisma schema
3. 实现微信登录接口
4. 实现地址 CRUD 接口
5. 小程序改造为请求真实后端
