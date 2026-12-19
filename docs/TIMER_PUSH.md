# 锁屏提醒与手机提醒

## 使用和验收

在「记录 → 今日任务清单 → 今天的计划」点「时间偏好」左边的「番茄钟」。可关联今日任务。倒计时分专注、短休和长休。正向计时的目标在右上角设置中调整，可设 0–1440 分钟，0 表示不限时。达到目标会提醒，秒表继续走，点结束才保存。

- 从开始或继续的时间戳计算用时。暂停时间不计入，按完整分钟计入开始日的个人专注、关联任务和近 7 日统计。休息不入账。正在计时的同一账号请使用同一版本的网页，避免旧版把正计时当成倒计时处理。
- 离开番茄钟页面后，拖动浮窗左侧的手柄调整位置，点时间返回，点 × 只隐藏本轮浮窗。到点后会重新出现。前台铃声可选单次、循环或关闭。切回页面后补显示完成卡片，不补响铃。
- 点番茄钟右上角的设置，在「前台结束铃声」旁点「试听铃声」，无需开一轮计时。若听不到，检查网页静音、浏览器声音权限、设备音量和输出设备。浏览器拦截自动播放时，完成卡会提供手动重试。
- 勾选「专注和休息结束时发送系统通知」并允许通知。支持推送的设备可在同一处勾选「锁屏时也提醒」。锁屏订阅立即生效，每台设备分别开启。取消该勾选或退出登录会尝试撤销本机订阅。
- 在有 HTTPS 的测试前端用自己的测试账号登录。iPhone / iPad 需要系统 16.4 或更高版本，在 Safari 用「分享 → 添加到主屏幕」，从主屏幕打开后再设置通知。普通 Safari 标签页锁屏后只能依靠回前台补提示。参见 [WebKit 的主屏幕 Web Push 说明](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)。
- 实机验收可用 1 分钟短休，避免增加专注时长。先确认没有进行中的计时，保存原设置，开启订阅，开始短休并锁屏。应收到休息结束通知。点通知应进入番茄钟，显示完成卡且不补响。复查暂停、重置或提前结束后原定时间不会再次推送，再恢复原设置。声音受系统音量、静音和专注模式影响。网络和系统调度会产生延迟。
- 电脑的 localhost:5173 仅用于本地开发。手机需要能访问的 HTTPS 前端、对应的登录回调地址和正确的测试库配置。请勿用正式站登录测试空间。测试数据库不等于一个已部署的测试前端。
- 「想你了」和问答页「戳一下」可以推到对方手机。在首页「站内提醒」顶部设置「手机提醒」，默认开启，按接收账号生效。已订阅番茄钟的设备沿用原有订阅，其他设备点「开启本机手机通知」授权。锁屏标题只含昵称和提醒类型，点击分别进入首页或对应题目。早安、晚安和训练留言只在站内显示。关闭后会取消该账号所有设备上排队等待的这类推送，重新开启不补发。已交给推送服务的通知仍可能送达。
- 本机订阅与番茄钟「锁屏时也提醒」共用一份设备登记，两边都能开启；在番茄钟设置里取消勾选或退出登录会撤销订阅，此时回到「站内提醒」弹层重新开启即可。每类推送的队列、领取与回执彼此独立，互不影响番茄钟的结束提醒。

## 部署范围

测试项目 `withU-test` 的编号是 `iwfxgceqlqkquqiiohry`，正式项目 `withU` 与它均已启用番茄钟推送，勿重复执行。两个项目使用各自独立的密钥和订阅，不要混用或互相复制。**手机提醒（007/008 与 `notice-push`）尚未在这两个项目执行**，需按下文步骤 6 各做一次；先在 `withU-test` 实机验收，再由维护者在 `withU` 执行并验收。下列步骤仅用于以后新增环境或排障重建；针对已完成 001–004 的旧环境，不能重跑初始化。GitHub Pages 只部署前端。

客户端继续写入 `study_sessions` 中本人的 `current` 记录。原有用户、空间、任务和截止时间共同用于同步，订阅仅保存在私有表。倒计时暂停、重置、提前结束后原截止时间失效。若隐藏的页面先自动结算，保留自然到期时间供调度读取。正计时只为设定了未来目标的会话安排推送。服务端只发送类型、会话 ID 和提醒类别，不包含任务标题、成员资料或记录正文。

## 为新的环境启用

先备份，核对目标项目名及编号。以下为 Supabase CLI 3.7 命令，`<ref>` 替换为已核实的目标项目编号。全程显式指定目标，先检查是否已存在同名表、函数、密钥和任务。

1. 执行 [005_timer_push.sql](../supabase/migrations/005_timer_push.sql)，新增私有设备表、配置表、到期视图和 RPC。设备只能由登录且已配对的本人登记或撤销，领取和回执函数仅供服务角色使用。

   ```sh
   supabase db query --remote=<ref> --file supabase/migrations/005_timer_push.sql
   ```

2. 在受信任的本地环境为这个项目生成一对独立的 P-256 VAPID 密钥和独立的 32 字节以上随机调度令牌。使用 Base64URL 无填充编码，公钥为未压缩的 65 字节。私钥和令牌仅保存到密钥管理器和服务器。用仓库外、限制访问权限的临时文件传入以下四项，完成后清除临时文件。勿把真实值写入前端、Git、日志或聊天记录。

   | Edge Function Secret | 内容 |
   | --- | --- |
   | VAPID_SUBJECT | 可联系维护者的 HTTPS 地址或 mailto 地址 |
   | VAPID_PUBLIC_KEY | VAPID 公钥 |
   | VAPID_PRIVATE_KEY | VAPID 私钥 |
   | WITHU_CRON_SECRET | 独立随机调度令牌 |

   ```sh
   supabase secrets set --remote=<ref> --env-file <private-env-file>
   supabase functions deploy timer-push --remote=<ref> --no-verify-jwt --use-api
   ```

   函数仅接受带正确 `x-withu-cron` 的 POST，使用恒定时间比较。数据库服务密钥使用 Edge 运行环境提供的值，不写入客户端。关闭网关 JWT 校验时必须保留函数内的调度令牌验证。

3. 在目标项目 Vault 添加 `withu_push_project_url`（形如 `https://<ref>.supabase.co`，末尾无斜杠）和 `withu_push_cron_secret`（与该环境的 WITHU_CRON_SECRET 完全一致）。仅将 VAPID 公钥写进数据库配置，下面占位符替换为公钥。

   ```sql
   insert into withu_private.timer_push_config(public_key) values ('<VAPID_PUBLIC_KEY>');
   ```

4. 确认 Vault 可用并允许启用 pg_cron 和 pg_net，最后执行 [006_timer_push_cron.sql](../supabase/migrations/006_timer_push_cron.sql)。参见 [Supabase Cron](https://supabase.com/docs/guides/cron/quickstart) 和 [定时调用 Edge Functions](https://supabase.com/docs/guides/functions/schedule-functions)。

   ```sh
   supabase db query --remote=<ref> --file supabase/migrations/006_timer_push_cron.sql
   ```

5. 检查以下查询，以及不带调度令牌的请求是否被拒绝（403）。先用隔离测试账号验收，再按项目约定发布对应的前端版本。

   ```sql
   select j.jobname, j.active, j.schedule,
     (select status from cron.job_run_details d where d.jobid=j.jobid
      order by d.start_time desc limit 1) as last_status
   from cron.job j where j.jobname='withu-timer-push';
   select count(*) as subscribed_devices from withu_private.timer_devices;
   select count(*) as due_now from withu_private.due_timer_pushes;
   ```

6. 启用手机提醒前，先确认两个账号都已加载带开关的前端及新版通知 worker，知悉现有订阅会收到新类型提醒，并按本人意愿设置开关。先在测试项目执行 [007_notice_push.sql](../supabase/migrations/007_notice_push.sql)（队列、入队及关闭清理触发器、领取与回执 RPC），部署 `notice-push` 函数，再执行 [008_notice_push_cron.sql](../supabase/migrations/008_notice_push_cron.sql)（调度函数与定时任务）。每个脚本只执行一次，先确认同名表、函数、触发器与任务不存在。双机验证锁屏送达、跳转、关闭、重新开启和番茄钟提醒后再决定是否启用正式环境。

   ```sh
   supabase db query --remote=<ref> --file supabase/migrations/007_notice_push.sql
   supabase functions deploy notice-push --remote=<ref> --no-verify-jwt --use-api
   supabase db query --remote=<ref> --file supabase/migrations/008_notice_push_cron.sql
   ```

   沿用本环境已有的 4 个 Edge Function Secret 与两枚 Vault 项，不新增密钥。`notice-push` 同样只接受带正确 `x-withu-cron` 的 POST，恒定时间比较；通知 TTL 为 600 秒。

   ```sql
   select j.jobname, j.active, j.schedule from cron.job j where j.jobname='withu-notice-push';
   select count(*) as pending_notices from withu_private.notice_push_queue where delivered_at is null;
   ```

## 运维与回退

每 5 秒检查一次，仅有到期订阅时才发 HTTP 请求。番茄钟每次最多领取 30 台设备，仅处理近 5 分钟到期的会话，每台设备同一轮最多尝试 4 次，通知 TTL 为 180 秒。手机提醒每次最多领取 30 条队列行，仅处理 10 分钟内入队的提醒，每台设备每条提醒最多尝试 3 次，通知 TTL 为 600 秒，已投递记录保留 1 天。收到 404 或 410 会清理失效订阅。若设备收不到消息，请检查权限、网络、项目配置、服务配额、函数状态及调度记录，避免导出设备端点或请求头。更换 VAPID 密钥对后需重新订阅。

需要暂停时只停对应任务，保留历史与其他调度。恢复前先修复问题并确认任务没有重名。勿重复运行整个迁移。

```sql
-- 暂停 / 恢复番茄钟
select cron.unschedule('withu-timer-push');
select cron.schedule('withu-timer-push','5 seconds','select withu_private.dispatch_timer_push();');
-- 暂停 / 恢复手机提醒
select cron.unschedule('withu-notice-push');
select cron.schedule('withu-notice-push','5 seconds','select withu_private.dispatch_notice_push();');
```

旧版前端回退前先让双方结束正计时并同步。即使不启用云端推送，前台铃声、计时与回前台补提示仍可运行。
