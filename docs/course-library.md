# HSK 1–9 课程库

学生目录使用配置包的 151 个话题。发布后每课使用同一套词卡、搭配与例句、课文页面。旧餐厅课的发布和作业记录沿用原路径。迁移 015 仅创建表和索引。

运行 node scripts/prepare-hsk-materials.mjs --level=1 整理教材。可指定 1、2、3，添加 --check 可验证素材文件。教师在 /teacher/courses/materials 核对教材来源。素材中的搭配和课文可能跨等级。

教师从 /teacher/courses/library 上传 JSON 数组，每批最多 30 课、750 KB。每课包含 id、topic、level 和 lesson。lesson 包含 title、grammar、words、phrases、lines 和 passageLength，可附 dialogue 整篇音频。title、grammar、meaning 和 translation 都使用中文、英语、法语、俄语、阿拉伯语、西班牙语六项数组。每个词条使用 serial、text、pinyin、meaning、audio、example 和布尔型 review。搭配使用 text、pinyin、translation、audio 和 example。课文及例句使用 text、pinyin、translation 和 audio。example 是从 0 开始的 lines 索引。passageLength 指前多少行属于课文。audio 指部署中以 /audio/ 开头的 MP3 路径。

结构检查通过后写入草稿版本。发布人员可选择多个已审校版本一起发布。结构检查不能确认发音、译文、跨课首学顺序或分级语法，发布前仍需核对。新导入的修订不会自动替换已发布版本。

## 正式域名的公开访问

正式域名访问跳转到 Vercel SSO。项目管理员可以在 Settings → Deployment Protection 将 Vercel Authentication 的范围设为 Standard Protection，同时在 Settings → Domains 确认 chinese-rose.vercel.app 绑定 Production。按 Vercel 的标准保护规则，正式域名可以公开访问，Preview 和 Staged 部署地址仍受保护。设置后，以未登录状态检查三种地址，再在正式域名验证中文伴注册和登录。

[Vercel Deployment Protection](https://vercel.com/docs/deployment-protection)
