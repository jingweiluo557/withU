-- Optional timer delivery. The existing study_sessions.current row is the
-- schedule, so pausing, resetting and changing the deadline need no second write.
begin;

create table withu_private.timer_push_config (
  singleton boolean primary key default true check(singleton),
  public_key text not null check(public_key ~ '^[A-Za-z0-9_-]{87}$')
);
create table withu_private.timer_devices (
  device uuid primary key default gen_random_uuid(),
  space_id uuid not null, user_id uuid not null,
  subscription jsonb not null check(octet_length(subscription::text) <= 4096),
  registered_at timestamptz not null default now(),
  delivered text, attempt_id text, attempts integer not null default 0,
  retry_at timestamptz, lease uuid,
  foreign key(space_id,user_id) references public.members(space_id,user_id) on delete cascade
);
create unique index timer_device_endpoint on withu_private.timer_devices ((subscription->>'endpoint'));
create index timer_device_owner on withu_private.timer_devices (space_id,user_id);
alter table withu_private.timer_devices enable row level security;
alter table withu_private.timer_push_config enable row level security;
revoke all on withu_private.timer_devices,withu_private.timer_push_config from public,anon,authenticated;

create function public.timer_push_key() returns text language sql stable security definer set search_path='' as $$
  select public_key from withu_private.timer_push_config where withu_private.my_space() is not null
$$;

create function public.timer_push_device(device_data jsonb, enabled boolean) returns void
language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  room uuid := withu_private.my_space();
  endpoint text := device_data->>'endpoint';
begin
  if room is null or uid is null then raise exception 'NO_MEMBERSHIP'; end if;
  if not enabled then
    delete from withu_private.timer_devices d
      where d.user_id=uid and d.space_id=room and d.subscription->>'endpoint'=endpoint;
    return;
  end if;
  if public.timer_push_key() is null then raise exception 'PUSH_NOT_CONFIGURED'; end if;
  if endpoint is null or octet_length(endpoint)>2000 or
     endpoint !~ '^https://(fcm[.]googleapis[.]com|updates[.]push[.]services[.]mozilla[.]com|([a-z0-9-]+[.])*push[.]apple[.]com|([a-z0-9-]+[.])*notify[.]windows[.]com)/[^[:space:]]+$'
     or coalesce(device_data#>>'{keys,p256dh}','') !~ '^[a-zA-Z0-9_-]{87}$'
     or coalesce(device_data#>>'{keys,auth}','') !~ '^[a-zA-Z0-9_-]{22}$'
     then raise exception 'INVALID_DEVICE'; end if;
  insert into withu_private.timer_devices as d (user_id,space_id,subscription)
    values(uid,room,$1)
    on conflict ((subscription->>'endpoint')) do update set subscription=excluded.subscription
      where d.user_id=uid and d.space_id=room;
  if not found then raise exception 'RENEW_DEVICE'; end if;
end $$;

-- A late background tab can settle its session before cron ticks. Retain only
-- the natural deadline in that case. Manual finishes have no notificationAt.
create view withu_private.due_timer_pushes as
  select d.device, s.payload->>'id' as session_id,
    case when s.payload->>'countUp'='true' then 'goal'
      when s.payload->>'mode'='focus' then 'focus' else 'break' end as kind
  from withu_private.timer_devices d join public.study_sessions s
    on d.space_id=s.space_id and d.user_id=s.user_id and s.id='current'
  cross join lateral (select case when s.payload->>'status'='running' and s.payload->>'running'='true'
      then s.payload->>'endsAt' when s.payload->>'status'='completed' then s.payload->>'notificationAt' end as ms) due
  where length(s.payload->>'id') between 1 and 100 and d.delivered is distinct from s.payload->>'id'
    and case when due.ms ~ '^[0-9]{13}$' then to_timestamp(due.ms::bigint / 1000.0) end
      between greatest(now()-interval '5 minutes',d.registered_at) and now()
    and (d.attempt_id is distinct from s.payload->>'id' or
      (d.attempts<4 and (d.retry_at is null or d.retry_at<=now())));
revoke all on withu_private.due_timer_pushes from public,anon,authenticated;

create function public.claim_timer_pushes()
returns table(device_id uuid, claim_id uuid, session_id text, kind text, subscription jsonb)
language sql security definer set search_path='' as $$
  with batch as (
    select q.* from withu_private.due_timer_pushes q
    join withu_private.timer_devices d on d.device=q.device
    order by q.device limit 30 for update of d skip locked
  )
  update withu_private.timer_devices d set
    lease=gen_random_uuid(), attempt_id=b.session_id,
    attempts=case when d.attempt_id=b.session_id then d.attempts+1 else 1 end,
    retry_at=now()+interval '45 seconds'
  from batch b where d.device=b.device
  returning d.device,d.lease,b.session_id,b.kind,d.subscription
$$;

create function public.finish_timer_push(device_id uuid,claim_id uuid,result text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if result='expired' then
    delete from withu_private.timer_devices where device=device_id and lease=claim_id;
  else
    update withu_private.timer_devices set lease=null,
      delivered=case when result='sent' then attempt_id else delivered end,
      retry_at=now()+interval '15 seconds'
    where device=device_id and lease=claim_id;
  end if;
end $$;

revoke all on function public.timer_push_key(),public.timer_push_device(jsonb,boolean),
  public.claim_timer_pushes(),public.finish_timer_push(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.timer_push_key(),public.timer_push_device(jsonb,boolean) to authenticated;
grant execute on function public.claim_timer_pushes(),public.finish_timer_push(uuid,uuid,text) to service_role;
commit;
