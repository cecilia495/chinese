# 中文伴 Render 试用部署

GitHub Pages 继续从 `gh-pages` 提供访客课程。Render 从 `render-backend` 拉取完整的 Next.js 源码。两者独立发布。Render 通过 HTTPS 提供 `/topics`、`/account` 和练习 API。Pages 的「试用 AI 餐厅陪练」链接直接打开 Render 的 `/topics`，登录 Cookie、麦克风录音上传和 API 都在 Render 同源页面工作。API 继续拒绝跨域的敏感请求，无需放宽 CORS 或依赖第三方 Cookie。语音使用 HTTPS 请求。

## 在 Render 导入

1. 登录 [Render Dashboard](https://dashboard.render.com/)，选 **New → Blueprint**。
2. 在 **Connect a repository** 里选 GitHub。若仓库没有显示，点 **Configure account**，在 GitHub 安装授权页选 **Only select repositories → cecilia495/chinese → Save**。返回 Render 选该仓库，然后将 **Branch** 设为 `render-backend`，Blueprint 路径保持 `render.yaml`。
3. 填写 Render 提示的 `PRACTICE_API_BASE`、`PRACTICE_API_KEY`、`PRACTICE_CHAT_MODEL`、`PRACTICE_ASR_MODEL`、`PRACTICE_TTS_MODEL`、`PRACTICE_TTS_VOICE`。接口须兼容 Chat Completions、语音识别和 MP3 语音合成。以后可从 Web Service 的 **Environment** 修改，可选男、女音色配置见 `.env.example`。密钥只填在 Render。Blueprint 会生成认证密钥，并为服务注入 PostgreSQL 内网连接串。
4. 确认计划页面后点 **Deploy Blueprint**。配置采用免费体验资源，Web 服务空闲时会休眠，免费 PostgreSQL 在创建后 30 天到期。试用结束前应评估保留或升级数据库。
5. 在 **Web Service → Events / Logs** 查看部署日志。服务使用 Node.js 24，通过 `npm ci --include=dev && npm run build -- --webpack` 构建。启动脚本先应用迁移（含 012）并核对校验和，再监听 `0.0.0.0:$PORT`（本地默认 10000）。重复启动时已应用迁移不会再次执行，迁移失败时新实例停止启动。
6. 服务显示 **Live** 后，复制页面上方真实的 `https://…onrender.com` 地址。将此公开地址作为 Pages 构建变量 `NEXT_PUBLIC_PILOT_ORIGIN`，发布前验证 `/api/health` 返回 HTTP 200 和 `{"app":"ok","database":"ok"}`。

## 试用账号、验收与更新

默认关闭对外注册。需要首个试用账号时，在尚未从 Pages 发布入口的情况下，于 Render 的 **Environment** 暂时将 `AUTH_DISABLE_SIGNUP` 改为 `false` 并重新部署，用 `/account` 建立专用试用账号，随后恢复 `true` 并重新部署。正式开放注册前需验收邮箱验证与密码找回。

登录后在设置选 HSK 2，打开 `/topics`。用真实麦克风录音、确认转写、进行两轮对话、播放普通话回复、结束练习、核对引用和反馈、刷新恢复并点击复练。额外核对实际手机浏览器和拒绝麦克风权限的提示。API 健康正常只说明应用与数据库可连通。AI 与语音供应商需要通过上述流程实际验收。

后续将后端源码提交到 GitHub 的 `render-backend`。Web Service 的 **Settings → Build & Deploy → Auto-Deploy** 应显示 **On Commit**。Render 重新构建与应用迁移，Pages 的部署分支独立。
