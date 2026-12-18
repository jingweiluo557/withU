# 发布和更新

番茄钟锁屏推送需要独立的服务端部署和设备授权。请先按[推送部署与验收说明](TIMER_PUSH.md)核对目标环境。原有倒计时和站内提醒无需推送配置。

1. 配置 [Supabase](SUPABASE.md) 后，在 GitHub 仓库 Settings → Secrets and variables → Actions → Variables 设置 SUPABASE_URL 和 SUPABASE_PUBLISHABLE_KEY。兼容旧名 SUPABASE_ANON_KEY。上述两个公开值也可通过 Actions Secrets 注入，构建后浏览器仍可获取它们。
2. Settings → Pages 的 Source 选择 GitHub Actions。进入 Actions → Publish with u → Run workflow，使用 main 分支。正式部署时不要勾选本机预览。
3. 工作流运行 npm ci、npm test、密钥类型校验，随后按实际仓库名设置 Vite base 并构建。只发布 dist。缺少正式配置时云端构建会停止，已发布版本仍保留。
4. 访问部署任务给出的地址。使用 https://用户名.github.io/仓库名/ 的形式，深层链接使用 #/daily/fitness/calendar 等路径。在二级页面刷新时仍从仓库根加载。
5. 以后向 main 推送通过测试的代码会自动部署。仅更新网页不会主动删除数据库记录。涉及数据库变更时，先备份并按版本应用新迁移。回滚网页应使用 git revert 并重新部署，不要重跑建表脚本。

本机预览只能在尚未连接 Supabase 的首次演示期间手动发布，页面会持续标注仅本机。正式上线后请勿发布本机模式。不要在同一 GitHub Pages 域名下托管不可信的脚本，子目录不能隔离同源浏览器存储。

本地测试可复制 .env.example 为 .env.local，填写 VITE_SUPABASE_URL 和 VITE_SUPABASE_PUBLISHABLE_KEY 后重启开发服务器。切勿提交 .env.local。使用独立测试项目，避免向正式空间写入测试记录。

参考 [Vite GitHub Pages 指南](https://vite.dev/guide/static-deploy.html#github-pages)。
