# 中文伴 · Speak Chinese with AI

面向成人学习者的独立普通话学习网站。当前完成阶段 2，提供账户、首次学习设置和跨设备偏好恢复。

## 访客模式

需要 Node.js 22 或更新的受支持版本与 npm。

```bash
npm ci
npm run dev
```

访问 http://localhost:3000。访客默认以 English / HSK 2 打开首页。可在顶部更改等级和界面语言，设置保存在当前浏览器。

## 启用账户

准备一个可连接的 PostgreSQL 数据库。首次部署需要使用有权限建表和建索引的数据库用户运行迁移。

```bash
cp .env.example .env.local
openssl rand -base64 32
```

将生成值填入 `.env.local` 的 `BETTER_AUTH_SECRET`，填写 `DATABASE_URL`。本地可使用模板提供的 `BETTER_AUTH_URL=http://localhost:3000`。部署时将其设置为浏览器实际访问的 HTTPS URL。

```bash
npm run db:migrate
npm run dev
```

从首页底部进入「登录」，可通过邮箱和密码注册或登录。首次登录选择界面语言和 HSK 等级后进入首页。后续可进入「设置」修改，两项偏好随账户保存在 PostgreSQL 中。「账户」页允许退出。认证由 Better Auth 处理，档案写入使用已验证会话的用户 ID。

阶段 2 的邮箱密码账户供本地及受控试用。邮箱所有权验证、邮件与密码找回流程尚未接入。应用的基础请求限流由 Better Auth 持久保存在 PostgreSQL 中。用反向代理接入实际流量时，在代理处限制认证流量。

## 构建、检查与运行

```bash
npm run lint
npm run build
npm run typecheck
npm start
```

应用采用 Next.js App Router、React、TypeScript、原生 CSS 和标准 PostgreSQL 客户端 `pg`，以单一 Node.js 应用运行。访问 `/api/health` 检查数据库连接。

| 数据库状态 | HTTP | 响应字段 |
| --- | --- | --- |
| 连接未配置 | 200 | `not_configured` |
| 实际执行 `SELECT 1` 成功 | 200 | `ok` |
| 连接或查询失败 | 503 | `unavailable` |

## 文件结构

| 路径 | 用途 |
| --- | --- |
| `src/app/layout.tsx`、`page.tsx`、`globals.css` | 页面外壳、响应式首页和统一样式 |
| `src/app/[activity]/page.tsx` | 三个学习入口与设置、生词及进度页面 |
| `src/app/account/`、`src/app/api/auth/`、`src/lib/auth.ts` | 中英文账户页与 Better Auth 路由 |
| `src/app/actions.ts`、`src/lib/preferences.ts` | 校验和读写当前会话的学习者偏好 |
| `src/lib/i18n.ts`、`src/lib/learner.ts` | 中英界面字典、共享等级和语言类型 |
| `src/app/api/health/route.ts`、`src/lib/db.ts` | PostgreSQL 连接池与健康检查 |
| `db/migrations/`、`scripts/migrate.mjs` | 版本化建表、迁移校验与执行 |
| `src/lib/content.ts` | 按等级检索原创示例的入口 |
| `public/images/` | 三张为本项目生成的首页照片风格配图 |

## 当前范围

逐步学习和话题对话按当前等级显示 HSK 1–3 原创示例。等级分组用于演示，教材内容及正式的 HSK 等级标签还有待参照大纲审核。HSK 4–9 的课程入口显示暂未开放提示。自由交流、生词和进度页面展示功能入口。档案表为语速、音色和默认纠错方式预留字段，当前界面可修改语言和等级。

旧 Coze 源码备份和迁移报告用于判断可复用范围。历史数据、旧教材资产、语音样本和平台配置留在原附件中。后续可在 `samplesForLevel` 的读取接口接入带等级、主题标识、来源及审核状态的正式课程数据。下一阶段开发餐厅主题四步课程。
