-- Optional partner delivery for greetings, miss and question notices.
-- Reuses 005's private device subscriptions; scheduling and Vault live in 008.

begin;

-- An older timer-only worker cannot display these messages. Each device must
-- explicitly enable the extra category in the updated app before delivery.
create table withu_private.notice_devices (
  device uuid primary key references withu_private.timer_devices(device) on delete cascade
);
alter table withu_private.notice_devices enable row level security;
revoke all on withu_private.notice_devices from public,anon,authenticated;

create function public.notice_push_device(endpoint text, enroll boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare
  target uuid;
begin
  select d.device into target from withu_private.timer_devices d
    where d.user_id=auth.uid() and d.space_id=withu_private.my_space()
      and d.subscription->>'endpoint'=$1;
  if target is null then return false; end if;
  if enroll then
    insert into withu_private.notice_devices(device) values(target) on conflict do nothing;
  end if;
  return exists(select 1 from withu_private.notice_devices where device=target);
end $$;
revoke all on function public.notice_push_device(text,boolean) from public,anon,authenticated;
grant execute on function public.notice_push_device(text,boolean) to authenticated;

create table withu_private.notice_push_queue (
  space_id uuid not null,
  user_id uuid not null,
  sender_id uuid not null,
  notice_id text not null check(length(notice_id) between 1 and 120),
  device uuid not null references withu_private.timer_devices(device) on delete cascade,
  kind text not null check(kind in ('miss','question','morning','night')),
  sender_name text not null check(length(sender_name) between 1 and 24),
  question_id text check(question_id is null or question_id ~ '^[A-Za-z0-9_-]{1,120}$'),
  queued_at timestamptz not null default now(),
  delivered_at timestamptz,
  lease uuid,
  attempts integer not null default 0,
  retry_at timestamptz,
  primary key(space_id,user_id,notice_id,device),
  -- Undo deletes the original greeting and its pending deliveries atomically.
  foreign key(space_id,sender_id,notice_id) references public.notifications(space_id,user_id,id) on delete cascade,
  foreign key(space_id,user_id) references public.members(space_id,user_id) on delete cascade
);
create index notice_push_pending on withu_private.notice_push_queue(queued_at)
  where delivered_at is null;
alter table withu_private.notice_push_queue enable row level security;
revoke all on withu_private.notice_push_queue from public,anon,authenticated;

-- The notice row belongs to its sender; the recipient is the other member of the
-- same space. Only the recipient's own account-level opt-out suppresses a push.
create function withu_private.enqueue_notice_push() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  recipient uuid;
  nick text;
  disabled boolean;
  kind text := new.payload->>'kind';
begin
  if kind is null or kind not in ('miss','question','morning','night') then return null; end if;
  select m.user_id into recipient from public.members m
    where m.space_id=new.space_id and m.user_id<>new.user_id;
  if recipient is null then return null; end if;
  select btrim(m.nickname) into nick from public.members m
    where m.space_id=new.space_id and m.user_id=new.user_id;
  if nick is null then return null; end if;
  select coalesce((s.payload->>'enabled')='false',false) into disabled
    from public.user_settings s
    where s.space_id=new.space_id and s.user_id=recipient and s.id='noticePush';
  if disabled then return null; end if;
  insert into withu_private.notice_push_queue
    (space_id,user_id,sender_id,notice_id,device,kind,sender_name,retry_at,question_id)
  select d.space_id,d.user_id,new.user_id,new.id,d.device,kind,nick,
    -- Allow the 10s undo UI plus a small network margin. Never trust phone time.
    case when kind in ('morning','night') then now()+interval '15 seconds' end,
    case when kind='question' and new.payload->>'questionId' ~ '^[A-Za-z0-9_-]{1,120}$'
      then new.payload->>'questionId' end
  from withu_private.timer_devices d join withu_private.notice_devices nd on nd.device=d.device
  where d.space_id=new.space_id and d.user_id=recipient
  on conflict do nothing;
  return null;
end $$;
revoke all on function withu_private.enqueue_notice_push() from public,anon,authenticated;
create trigger notice_push_enqueue after insert on public.notifications
  for each row execute function withu_private.enqueue_notice_push();

-- Turning reminders back on must not replay pending or failed deliveries.
-- Already dispatched notifications cannot be recalled from the push service.
create function withu_private.clear_pending_notices() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  delete from withu_private.notice_push_queue q
    where q.space_id=new.space_id and q.user_id=new.user_id and q.delivered_at is null;
  return null;
end $$;
revoke all on function withu_private.clear_pending_notices() from public,anon,authenticated;
create trigger notice_push_opt_out after insert or update on public.user_settings
  for each row when (new.id='noticePush' and new.payload->>'enabled'='false')
  execute function withu_private.clear_pending_notices();

create function public.claim_notice_pushes()
returns table(device_id uuid, claim_id uuid, notice_id text, kind text,
  question_id text, sender_name text, subscription jsonb)
language sql security definer set search_path='' as $$
  with batch as (
    select q.* from withu_private.notice_push_queue q
    where q.delivered_at is null and q.queued_at>now()-interval '10 minutes'
      and q.attempts<3 and (q.retry_at is null or q.retry_at<=now())
      and not exists(select 1 from public.user_settings s
        where s.space_id=q.space_id and s.user_id=q.user_id and s.id='noticePush'
          and s.payload->>'enabled'='false')
    order by q.queued_at limit 30 for update skip locked
  )
  update withu_private.notice_push_queue q set
    lease=gen_random_uuid(), attempts=q.attempts+1,
    retry_at=now()+interval '45 seconds'
  from batch b
  where q.space_id=b.space_id and q.user_id=b.user_id
    and q.notice_id=b.notice_id and q.device=b.device
  returning q.device,q.lease,q.notice_id,q.kind,q.question_id,q.sender_name,
    (select d.subscription from withu_private.timer_devices d where d.device=q.device)
$$;

create function public.finish_notice_push(device_id uuid,claim_id uuid,result text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if result='expired' then
    -- The subscription itself is gone: let the cascade remove queued rows.
    -- Only the leased claim may retire a device.
    delete from withu_private.timer_devices d
      where d.device=device_id and exists(
        select 1 from withu_private.notice_push_queue q
        where q.device=d.device and q.lease=claim_id);
  else
    update withu_private.notice_push_queue set lease=null,
      delivered_at=case when result='sent' then now() else delivered_at end,
      retry_at=now()+interval '15 seconds'
    where device=device_id and lease=claim_id;
  end if;
  delete from withu_private.notice_push_queue
    where coalesce(delivered_at,queued_at)<now()-interval '1 day';
end $$;

revoke all on function public.claim_notice_pushes(),
  public.finish_notice_push(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.claim_notice_pushes(),
  public.finish_notice_push(uuid,uuid,text) to service_role;
commit;
