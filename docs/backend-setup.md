# Backend 环境与搭建说明

## 1. 当前环境检查结果

已经具备：

- Node.js：`v24.14.1`
- npm：`11.11.0`
- pnpm：`10.33.0`

说明：

- 当前机器可以运行 Node/NestJS 项目
- 当前仓库已经可以开始搭后端
- 本轮没有发现必须先安装 Node 的问题

## 2. 当前还缺什么

当前还没有实际安装后端依赖，因为本会话里 npm registry 无法联网。

你后续需要执行：

```bash
cd /Users/zhongyike/WeChatProjects/miniprogram-1/backend
npm install
```

或：

```bash
cd /Users/zhongyike/WeChatProjects/miniprogram-1/backend
pnpm install
```

## 3. 已经帮你搭好的内容

当前已经生成：

- `backend/` 目录
- NestJS 风格模块骨架
- `auth` 模块
- `users` 模块
- `addresses` 模块
- `health` 模块
- `database` 模块
- Prisma 基础配置
- `.env.example`

## 4. 第一批接口骨架

目前预留好的接口：

1. `GET /api/health`
2. `POST /api/auth/wechat-login`
3. `GET /api/users/:id`
4. `GET /api/addresses`
5. `POST /api/addresses`
6. `PATCH /api/addresses/:id`

这些接口现在还是 skeleton，目的是先把工程结构搭起来。

## 5. 本地运行流程

### 第一步：安装依赖

```bash
cd /Users/zhongyike/WeChatProjects/miniprogram-1/backend
npm install
```

### 第二步：创建环境变量

```bash
cp .env.example .env
```

确认数据库连接：

```env
DATABASE_URL=postgresql://postgres:postgres123@localhost:5433/putong
```

### 第三步：生成 Prisma Client

```bash
npx prisma generate
```

### 第四步：启动开发环境

```bash
npm run start:dev
```

### 第五步：访问健康检查

```bash
http://localhost:3000/api/health
```

## 6. 如果本机缺少环境时怎么补

这台机器当前不缺 Node 环境，但如果未来换机器，最少需要：

1. 安装 Node.js 20+
2. 安装 npm 或 pnpm
3. 安装 Docker
4. 启动 PostgreSQL 容器

推荐：

```bash
brew install node
```

如果需要 pnpm：

```bash
npm install -g pnpm
```

## 7. 下一步建议

当前最合理的继续动作是：

1. 安装 `backend` 依赖
2. 把 Prisma schema 和现有 PostgreSQL 库对应起来
3. 先实现 `POST /api/auth/wechat-login`
4. 再实现真实地址 CRUD
