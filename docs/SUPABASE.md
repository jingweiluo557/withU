# Supabase 配置

完成 001–004 后，还要执行 [009_protect_focus.sql](../supabase/migrations/009_protect_focus.sql) 保护专注明细。它不依赖 005–008 的可选推送功能。已安装的项目无须重跑。

1. 在 [Supabase Dashboard](https://supabase.com/dashboard) 使用 GitHub 登录并创建 Free 组织和新项目。选择实际网络延迟较低的区域，数据库密码保存在本人的密码管理器中。项目管理账号和应用内用户账号分别授权，另一位用户不需要成为项目管理员。
2. 打开 SQL Editor，新建查询，在新项目完整运行 [001_with_u.sql](../supabase/migrations/001_with_u.sql) 一次。然后依次运行 [002_daily_and_profiles.sql](../supabase/migrations/002_daily_and_profiles.sql)、[003_midnight.sql](../supabase/migrations/003_midnight.sql) 和 [004_partner_period.sql](../supabase/migrations/004_partner_period.sql)。已有数据库只执行尚未应用的增量脚本。番茄钟锁屏推送所需的 `005_timer_push.sql`、`006_timer_push_cron.sql` 及对应的函数、密钥和定时任务另见 [TIMER_PUSH.md](TIMER_PUSH.md)。
3. 在 Storage 检查私有桶 withu。允许 WebP、PNG、JPEG，单文件上限 2 MiB。访问规则在 storage.objects，路径依次为房间 ID、上传者 ID、用途、文件名。文件读取使用 30 分钟签名链接，获取链接者在有效期内可访问，请勿转发。禁止改为公共桶。
4. 在 Database 的 Publications 检查 supabase_realtime 包含 public.spaces。每次个人记录变动都由同一事务更新所属空间的 revision。浏览器订阅这一行，收到变化再按权限读取数据，避免将整篇日记放进广播。前台每 10 秒检查版本并在恢复连接、返回前台时补查。
5. 在 Authentication 的 URL Configuration 中设置 Site URL 为 Pages 站点根地址，包含仓库路径和末尾斜杠。将同一地址加入 Redirect URLs。本地调试按需单独加入 `http://localhost:5173/`（如果实际用 `127.0.0.1` 打开，则两者都要加入）。正式环境不要使用宽泛通配符。
6. 在 Authentication 的 Providers 中启用 GitHub，复制其中的回调地址。到 [GitHub OAuth Apps](https://github.com/settings/developers) 注册 OAuth App。Homepage URL 填 Pages 根地址，Authorization callback URL 使用 Supabase 给出的地址，通常为 https://项目编号.supabase.co/auth/v1/callback 。将 GitHub Client ID 和 Client Secret 只填入 Supabase 的 GitHub Provider 并保存。应用使用 PKCE，登录后回到站点根路径。
7. 从 Supabase 项目 Connect 或 API Keys 取得 Project URL 和 Publishable Key。前端使用公开客户端密钥，数据库权限由 RLS 和 Auth 控制。不要将数据库密码、OAuth Client Secret、secret 或 service_role 密钥填入前端、聊天、仓库或 VITE 环境变量。

## 权限检查

成员和房间只允许通过受限函数创建和绑定。邀请码只保存摘要。唯一约束和行锁限制两人容量。个人写入检查登录用户 ID，读取检查房间 ID，共同任务和心愿允许同房双方更新。版本不符会回滚整次写入。私有偏好、专注背景和反馈仅本人可读。

公开站点允许 GitHub 用户各自创建隔离空间。若希望仅两人能注册，请在两人首次登录成功后关闭 Authentication 中的新用户注册，保留已有账号登录。数据库管理员拥有项目级访问能力，应用未提供端到端加密。

参考 [GitHub 登录](https://supabase.com/docs/guides/auth/social-login/auth-github)、[RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)、[私有存储](https://supabase.com/docs/guides/storage/buckets/fundamentals)。
