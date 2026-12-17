# with u · 我们的小日子

一个奶油纸张、柔和粉白与手绘猫咪风格的情侣／好友日常记录 Web 应用。移动优先，桌面端以 480px 居中展示。所有插画均为项目内 SVG，无需外部图片或字体服务。

## 启动

需要 Node.js 20.19+ 或 22.12+（推荐 Node.js 24）。

```bash
npm ci
npm run dev
```

打开终端显示的地址，通常为 http://localhost:5173。手机与电脑在同一局域网时，可访问终端显示的 Network 地址。

```bash
npm run build       # 构建到 dist/
npm run preview     # 预览构建结果
npm test            # 日历、筛选、保存与数据校验测试
npm run test:e2e    # 本机 Chrome 中的完整交互测试
npm run test:cloud  # 两个浏览器会话和本地 PostgreSQL 联调
```

浏览器测试使用本机安装的 Google Chrome，无需额外下载浏览器。运行测试时自动启动开发服务器，界面截图保存在 `outputs/with-u/`。

## 使用与部署

- [双人使用说明](docs/USER_GUIDE.md)
- [性别、经期权限、专注时长与每日一问改进路线](docs/UPGRADE.md)
- [Supabase 数据库、GitHub 登录和 Storage](docs/SUPABASE.md)
- [GitHub Pages 部署与更新](docs/DEPLOYMENT.md)
- [备份、迁移和已知限制](docs/BACKUP.md)

## 模式

没有配置环境变量时，开发版使用浏览器本地存储和演示数据。线上云端版本使用两个独立的 GitHub 身份，邀请码配对，数据分空间保存。请检查站内的连接提示，公开网址本身不能证明已经接通云端。

## 工程结构

| 目录 | 说明 |
| --- | --- |
| src/adapters | 本地存储、Supabase 连接、将数据库记录转换成当前用户视角、按条写入变更 |
| src/context | 登录、配对、同步、心情、问答、日常和健身状态 |
| src/services | 登录、图片压缩、私有文件上传和临时链接 |
| src/components | 首页、日记、问答、每日记录、相册、心愿、资料和数据迁移 |
| src/lib 和 src/data | 日期、计时、计算和本地演示题库 |
| supabase/migrations | 新项目建表脚本、权限策略、同步和文件配置 |
| tests | 单元、数据库、浏览器和双会话联调测试 |

本地浏览器测试使用演示数据。双会话联调在独立目录构建生产版本，使用真实迁移脚本、PGlite 和模拟的登录及 Storage 响应，覆盖轮询恢复。真实 OAuth、Realtime 和图片服务需要单独在线验收。
