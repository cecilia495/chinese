# 中文伴 Vercel 部署

`vercel-production` 使用 Next.js 原生 Node.js Functions，项目根目录为仓库根目录，使用 `vercel.json` 的构建命令。该分支先做 Preview，待真实语音验收通过后再切换生产分支。现有 Pages 独立发布。

## Preview 环境

在 Vercel 项目的 **Storage** 从 Marketplace 创建 PostgreSQL（例如 Neon），先使用独立的预览数据库。在 **Settings → Environment Variables** 将以下变量仅应用到 Preview（可限定到 `vercel-production`）：

- `DATABASE_URL`：应用的 PostgreSQL 池化连接串。若集成使用其他变量名，把池化连接串配置到这个变量名。
- `DATABASE_URL_UNPOOLED`：Neon 自动注入的直连连接串，用于运行迁移。兼容原来手动配置的 `DATABASE_DIRECT_URL`，两者同时存在时优先采用 Neon 自动变量。保留连接串的 TLS 设置。
- `BETTER_AUTH_SECRET`：预览专用的高强度随机密钥，至少 32 字符。
- `PRACTICE_API_BASE`、`PRACTICE_API_KEY`、`PRACTICE_CHAT_MODEL`、`PRACTICE_ASR_MODEL`、`PRACTICE_TTS_MODEL`、`PRACTICE_TTS_VOICE`：供应商的 HTTPS 接口、密钥、模型与音色。接口须兼容 Chat Completions、语音上传转写和 MP3 合成。

保持 Vercel 自动公开给函数的 System Environment Variables 启用。预览使用部署详情里的部署专属 URL（`VERCEL_URL`），生产使用 `VERCEL_PROJECT_PRODUCTION_URL`。如需用固定域名验收，可为对应环境将 `BETTER_AUTH_URL` 设为该 HTTPS origin。用同一地址打开练习和登录。生产与预览应使用各自的数据库和密钥。

设置保存后重新部署 Preview。预览构建要求数据库连接变量成对配置，先检查连接目标匹配并测试池化连接，再使用直连执行迁移（含 012、事务和校验和检查）。构建也通过应用使用的连接核对 012 已写入迁移台账。核对构建日志，然后访问 `/api/health`，预期为 HTTP 200 且 `database` 与 `app` 均为 `ok`。本地在没有数据库变量时仍可单独验证构建。

## 验收

使用隔离预览账号，选 HSK 2，在 `/topics` 进行实际录音、转写、两轮回答、普通话播放、结束反馈与复练。核对反馈引用学生的实际表达。验收需要可访问的预览部署和真实供应商。暂时创建试用账号后，可配置 `AUTH_DISABLE_SIGNUP=true` 并重新部署；已有账号仍可登录。Vercel 现有部署保护可用于限制此期间的访问。

现有录音请求上限为 4 MiB（另留 multipart 开销），保留严格同源验证。试用不启用研究录音桶。教师端大批量录音 ZIP 受 Vercel Functions 响应大小限制，需要单独验收后再开放相关研究流程。
