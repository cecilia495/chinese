# 中文伴 · Speak Chinese with AI

面向成人学习者的独立普通话学习网站。目前是阶段 1，可在本地独立启动。

## 本地启动

需要 Node.js 22 或更新的受支持版本与 npm。

```bash
npm ci
npm run dev
```

访问 http://localhost:3000。默认以 English / HSK 2 打开首页。点击顶部等级、语言或设置图标可以修改偏好，保存后返回首页。当前的偏好由服务端读取浏览器 Cookie。

## 构建与运行

```bash
npm run lint
npm run build
npm run typecheck
npm start
```

应用采用 Next.js App Router、React、TypeScript、原生 CSS 和标准 PostgreSQL 客户端 `pg`。以单一 Node.js 应用运行。阶段 1 可以直接浏览页面。要验证数据库连接，可将 `.env.example` 复制为 `.env.local`，填写适用于本地 PostgreSQL 的 `DATABASE_URL`，然后重启应用。访问 `/api/health` 检查连接。

| 数据库状态 | HTTP | 响应字段 |
| --- | --- | --- |
| 连接未配置 | 200 | `not_configured` |
| 实际执行 `SELECT 1` 成功 | 200 | `ok` |
| 连接或查询失败 | 503 | `unavailable` |

## 文件结构

| 路径 | 用途 |
| --- | --- |
| `src/app/layout.tsx`、`page.tsx`、`globals.css` | 页面外壳、响应式首页和统一样式 |
| `src/app/[activity]/page.tsx` | 三个入口的示例页面，以及设置、生词和进度页面 |
| `src/app/actions.ts` | 校验并保存当前浏览器的设置 |
| `src/app/api/health/route.ts`、`src/lib/db.ts` | PostgreSQL 连接池与健康检查 |
| `src/lib/i18n.ts` | 中英界面字典 |
| `src/lib/learner.ts`、`preferences.ts` | 共享的 HSK 等级、语言类型与偏好读取 |
| `src/lib/content.ts` | 按等级检索原创示例的入口 |
| `public/images/` | 三张为本项目生成的首页照片风格配图 |

## 阶段边界

逐步学习和话题对话按当前等级显示 HSK 1–3 原创示例。当前等级分组用于演示，教材内容及正式的 HSK 等级标签还有待参照大纲审核。HSK 4–9 的课程入口显示暂未开放提示。自由交流、生词和进度页面展示功能入口。

旧 Coze 源码备份和迁移报告用于判断可复用范围。项目从空仓库搭建。历史数据、旧教材资产、语音样本和平台配置均留在原附件中。以后可在 `samplesForLevel` 对应的读取边界接入按等级、主题标识、来源与审核状态组织的课程数据。后续迁移可以先核验旧资源的来源、关联及授权，再编写可单独运行的导入程序。

下一阶段接入真实身份认证、PostgreSQL 学习者档案及版本化迁移，把偏好升级为跨设备保存，并复核中英界面。后续阶段再增加正式课程、模型和语音适配器、词库、进度记录、教师后台及授权录音。当前启动无需 Coze、AI 或语音服务。
