# 中文伴 · Speak Chinese with AI

面向成人学习者的独立普通话学习网站。当前完成阶段 3，提供账户、跨设备偏好和 HSK 1–3 餐厅主题四步课程。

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

## 餐厅主题四步课程

从首页进入「逐步学习」（`/learn`）。HSK 1 练习点主食和茶，HSK 2 练习询问一道菜和做选择，HSK 3 练习看菜单并确认总价。课程包含词汇配图和例句、带字幕及译文的听力题、跟读录音回放和点餐互动。可跳过某一步，课程结束页会显示实际完成数。切换界面语言后，同一账户或访客的同等级课程状态可在当前标签页恢复。

普通话示范音频随项目提供，可慢速播放，无需运行时语音服务。跟读及口头作答使用浏览器录音，麦克风需要 HTTPS 或 localhost 和浏览器授权。录音只留在当前页面内存，离开对应步骤或重新录制时回收。听力题根据选择判断；口头作答和跟读可以自行回放对照。跨设备的课程进度和生词收藏属于后续阶段。

默认的引导式点餐可以用不同回答改变店员回复，访客也可使用。要启用额外的 AI 角色练习，先启用账户并运行迁移，再配置下列变量。

| 变量 | 值 |
| --- | --- |
| `DINING_MODEL_URL` | 完整的 OpenAI 兼容 Chat Completions 地址 |
| `DINING_MODEL_KEY` | 模型服务密钥 |
| `DINING_MODEL_NAME` | 实际部署的模型名 |

AI 模式向配置的服务发送学习者键入的文本和当次对话上下文，上下文中的 HSK 等级来自服务器档案。应用限制单次输入长度、上游超时和每个账户的短时请求量。课程记录和 AI 回复在本阶段留在当前标签页，数据库仅保存账户档案和模型请求计数。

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
| `src/app/learn/`、`src/lib/dining.ts`、`src/lib/dining-i18n.ts` | 餐厅四步课程、媒体控件、三档原创教学内容与中英文案 |
| `src/app/api/learn/dining/reply/`、`src/lib/dining-model.ts` | 经账户验证的可选模型接口 |
| `public/images/dining/`、`public/audio/dining/` | 课程配图、普通话示范 MP3 和音色来源的许可文件 |
| `public/images/` | 三张为本项目生成的首页照片风格配图 |

## 课程来源与当前范围

- 原创任务参照用户提供的《新版 HSK 考试大纲》任务部分。对应 PDF 物理页码 8（一级「问答中国传统饮食」）、10–11（二级「问答日常饮食」）、14–15（三级「交流饮食情况」）。学习例句和对话是原创练习，等级取自教学目标和选用词汇。
- 正式目标词按大纲词汇表编号核对。一级为茶（17）、米饭（125）、面条儿（127），二级为还是（352）、鱼（483），三级为菜单（545）、碗（869）、一共（923）。
- 课程图片从用户提供的旧 Coze 备份 `public/images/dining/` 选取并压缩为 WebP。示范音频离线使用 MeloTTS Chinese/English 的普通话合成音色生成，来源及 MIT 许可见 `public/audio/dining/MELOTTS-LICENSE.txt`。音频供示范使用，专业语音质量审核与男女音色选择留待语音阶段。
- 三份 HSK 1–3 教材超过当前环境 32 MiB 文件传输上限。本阶段的词汇映射以已读取的大纲为依据。
- HSK 4–9 课程暂未开放。话题对话目前提供本级餐厅情景预览。下一阶段接入通用 AI 话题与自由交流、实时 ASR/TTS 和纠错模式。旧平台历史数据、教材文件和语音样本留在原附件中。
