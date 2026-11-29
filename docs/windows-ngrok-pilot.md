# 中文伴 Windows 小规模试用

GitHub Pages 继续托管访客课程。试用入口打开 ngrok 域名上的完整餐厅陪练页。该页面的登录、设置、录音上传、AI 对话和语音播放都使用同一个 HTTPS 来源。后端以 Next.js、Node.js 22+、Better Auth 和 PostgreSQL 运行，语音通过 HTTPS 上传与下载，当前流程无需 WebSocket。ngrok 转发到本机端口 3000，应用与 PostgreSQL 需要保持运行。

## 首次设置

1. 解压完整版源码，安装 Node.js 22 或更新的受支持版本与 PostgreSQL，创建独立试用数据库。把 `.env.example` 复制成 `.env.local`。本地填写 `DATABASE_URL`，可采用 `postgresql://用户:密码@127.0.0.1:5432/数据库名` 的形式。连接串中的特殊字符需要 URL 编码。数据库只供本机应用访问。
2. 在 PowerShell 运行 `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`，将生成值保存到本机 `.env.local` 的 `BETTER_AUTH_SECRET`。在同一文件填写 `PRACTICE_API_BASE`、`PRACTICE_API_KEY`、`PRACTICE_CHAT_MODEL`、`PRACTICE_ASR_MODEL`、`PRACTICE_TTS_MODEL`、`PRACTICE_TTS_VOICE`。服务要兼容 Chat Completions、语音转写和 MP3 语音合成。选用已试听通过的普通话音色；课程内 D/E 录音与 AI 合成音色分别配置。试用先留空研究录音存储配置。
3. 从 [ngrok Windows 下载页](https://ngrok.com/download/windows) 安装客户端。在自己的 PowerShell 中运行 `ngrok config add-authtoken <你的令牌>`，其中令牌来自 [ngrok 控制台](https://dashboard.ngrok.com/get-started/your-authtoken)。令牌只保存在本机 ngrok 配置，避免在聊天、截图或仓库中分享。另从控制台复制分配给账户的 HTTPS 域名，后续只需分享这个公开地址。
4. 在项目根目录运行下列命令。脚本安装依赖、应用迁移（含 012）、校验配置、构建并启动本地应用。首次在本地注册试用账号，在设置中选 HSK 2，然后打开 `/topics`。如本地 `AUTH_DISABLE_SIGNUP=true`，先在本地引导阶段临时设为 `false`，建好账号后结束本地进程。

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-windows-pilot.ps1 -Setup -LocalOnly
```

## 每次启动公开试用

在下面命令中替换为控制台分配给你的实际域名。首次设置后可省略 `-Setup`，更新源码后加回该选项。脚本会关闭公开注册，现有试用用户可在 ngrok 页面登录。需要新增账号时，先结束公开试用，再通过本地模式注册。

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-windows-pilot.ps1 -PublicUrl 'https://你的实际域名.ngrok-free.dev'
```

看到 `Pilot healthy` 时，脚本已从公网 HTTPS 地址检查了 `/api/health` 和数据库。保持电脑、数据库和脚本运行。可以用 Ctrl+C 结束试用。免费 ngrok 域名可能在首次打开时显示浏览器确认页；确认后继续到网站。登录时使用 ngrok 地址，原先的本地登录状态不会转移。

## Pages 配置与验收

将公开 HTTPS 域名配置为 Pages 源码构建时的 `NEXT_PUBLIC_PILOT_ORIGIN`，结合现有的 `NEXT_PUBLIC_BASE_PATH=/chinese` 重新构建、发布。配置值只包含公开 origin。试用按钮位于「选择话题」，链接打开该域名的 `/topics`。没有实际域名时留空。发布前，从手机移动网络打开 HTTPS 试用页并登录，实际录音，确认转写后完成两轮对话，播放普通话回复，结束练习后核对引用、反馈与复练题，再点击复练。测试时也要检查麦克风拒绝和识别失败提示。服务端会拒绝从 Pages 域名直接发起的敏感跨域请求。

可先用 `node scripts/probe-practice-voice.mjs ./public/audio/dining/2/fish.mp3` 对真实供应商执行识别、两轮对话和合成冒烟测试，该命令会使用服务额度。生产域名、实际试用账号和麦克风仍需按上述浏览器流程验收。
