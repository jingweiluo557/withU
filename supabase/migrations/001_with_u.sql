-- Run once on a new Supabase project. All changes are transactional.
begin;
create schema if not exists withu_private;
revoke all on schema withu_private from public, anon;
grant usage on schema withu_private to authenticated;

create table public.spaces (
  id uuid primary key default gen_random_uuid(),
  name text not null default '我们的空间' check (length(name) between 1 and 40),
  together_since date not null,
  revision uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now()
);
create table public.members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  space_id uuid not null references public.spaces(id) on delete cascade,
  role text not null check(role in ('owner','partner')),
  nickname text not null check(length(btrim(nickname)) between 1 and 24),
  avatar text, last_active timestamptz default now() not null,
  unique(space_id,role), unique(space_id,user_id),
  check(avatar is null or (split_part(avatar,'/',1)=space_id::text and split_part(avatar,'/',2)=user_id::text))
);
create table withu_private.space_invites (
  space_id uuid primary key references public.spaces on delete cascade,
  digest bytea unique not null, expires_at timestamptz not null
);
alter table withu_private.space_invites enable row level security;
alter table public.members enable row level security;
alter table public.spaces enable row level security;
revoke all on public.members, public.spaces from anon, authenticated;
grant select on public.members, public.spaces to authenticated;

create function withu_private.my_space() returns uuid
language sql stable security definer set search_path = '' as $$
  select space_id from public.members where user_id = auth.uid()
$$;
revoke all on function withu_private.my_space() from public;
grant execute on function withu_private.my_space() to authenticated;
create policy room_only on public.spaces for select to authenticated using(id=(select withu_private.my_space()));
create policy partners_only on public.members for select to authenticated using(space_id=(select withu_private.my_space()));

-- The code is only returned to its creator. Lock and consume it in the join transaction.
create function public.manage_space(action text, nick text default null, since_day date default null,
  invite text default null, photo text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  room uuid := withu_private.my_space();
  token text;
  is_owner boolean;
begin
  if uid is null then raise exception 'LOGIN_REQUIRED'; end if;
  select exists(select 1 from public.members where user_id=uid and role='owner') into is_owner;
  if action in ('create','join') and room is not null then raise exception 'ALREADY_BOUND'; end if;
  if action='create' then
    if since_day is null or since_day > (now() at time zone 'Asia/Shanghai')::date then raise exception 'BAD_DATE'; end if;
    insert into public.spaces(together_since) values(since_day) returning id into room;
    insert into public.members(user_id,space_id,role,nickname) values(uid,room,'owner',btrim(nick));
    is_owner := true;
  elsif action='join' then
    select space_id into room from withu_private.space_invites
      where digest=sha256(convert_to(upper(btrim(invite)), 'UTF8')) and expires_at>now() for update;
    if room is null or exists(select 1 from public.members where space_id=room and role='partner')
      then raise exception 'INVALID_INVITE'; end if;
    insert into public.members(user_id,space_id,role,nickname) values(uid,room,'partner',btrim(nick));
    delete from withu_private.space_invites where space_id=room;
  elsif action='profile' and room is not null then
    update public.members set nickname=btrim(nick),avatar=photo,last_active=now() where user_id=uid;
    if is_owner and since_day is not null and since_day <= (now() at time zone 'Asia/Shanghai')::date then
      update public.spaces set together_since=since_day where id=room;
    end if;
  elsif action='visit' and room is not null then
    update public.members set last_active=now() where user_id=uid
      and ((last_active at time zone 'Asia/Shanghai')::date <> (now() at time zone 'Asia/Shanghai')::date
           or last_active < now()-interval '10 minutes');
    if not found then return null; end if;
  elsif action <> 'invite' or action is null then raise exception 'INVALID_ACTION';
  end if;
  if action in ('create','invite') then
    if not is_owner or exists(select 1 from public.members where space_id=room and role='partner')
      then raise exception 'NOT_AVAILABLE'; end if;
    token := upper(left(replace(gen_random_uuid()::text,'-',''),12));
    insert into withu_private.space_invites(space_id,digest,expires_at)
      values(room,sha256(convert_to(token,'UTF8')),now()+interval '24 hours')
      on conflict(space_id) do update set digest=excluded.digest, expires_at=excluded.expires_at;
    -- Check again after acquiring the invite lock in case a join raced a rotation.
    if exists(select 1 from public.members where space_id=room and role='partner') then raise exception 'NOT_AVAILABLE'; end if;
  end if;
  update public.spaces set revision=gen_random_uuid() where id=room;
  return token;
end $$;

-- Each row is one independently editable item. Natural ids for meals, dates, answers and active timers.
create function withu_private.collections() returns text[] language sql immutable set search_path='' as $$
  select array['mood_diaries','diary_comments','diary_reads','qa_answers','meal_records','study_tasks',
    'study_days','study_sessions','weight_records','period_records','fitness_records','fitness_active',
    'special_days','user_settings','photos','wishes','notifications','feedback']
$$;
grant execute on function withu_private.collections() to authenticated;
create function withu_private.bump_revision() returns trigger language plpgsql security definer set search_path='' as $$
begin
  update public.spaces set revision=gen_random_uuid() where id=coalesce(new.space_id,old.space_id);
  return null;
end $$;
revoke all on function withu_private.bump_revision() from public;
do $$
declare t text; readable text; writable text;
begin
  foreach t in array withu_private.collections() loop
    execute format('create table public.%I (
      space_id uuid not null, user_id uuid not null, id text not null check(length(id) between 1 and 120),
      payload jsonb not null check(jsonb_typeof(payload)=''object'' and octet_length(payload::text) <= 32768),
      version uuid not null default gen_random_uuid(), created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(), primary key(space_id,user_id,id),
      foreign key(space_id,user_id) references public.members(space_id,user_id) on delete cascade
    )', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated',t);
    execute format('grant select,delete,insert(space_id,user_id,id,payload),update(payload) on public.%I to authenticated',t);
    readable := 'space_id=(select withu_private.my_space())';
    if t in ('user_settings','feedback') then readable := readable || ' and user_id=(select auth.uid())'; end if;
    writable := 'user_id=(select auth.uid())';
    if t='wishes' then writable := 'true'; end if;
    if t='study_tasks' then writable := '(user_id=(select auth.uid()) or payload->>''owner''=''shared'')'; end if;
    execute format('create policy read_room on public.%I for select to authenticated using(%s)',t,readable);
    execute format('create policy own_insert on public.%I for insert to authenticated with check(space_id=(select withu_private.my_space()) and user_id=(select auth.uid()))', t);
    execute format('create policy editable on public.%I for update to authenticated using((%s) and (%s)) with check((%s) and (%s))',t,readable,writable,readable,writable);
    execute format('create policy removable on public.%I for delete to authenticated using((%s) and (%s))',t,readable,writable);
    execute format('create trigger changed after insert or update or delete on public.%I for each row execute function withu_private.bump_revision()',t);
    execute format('create index on public.%I(space_id, updated_at)', t);
  end loop;
end $$;

-- A diary edit keeps its identity. Removing a diary also removes its replies and read receipts.
alter table public.mood_diaries add column entry_id uuid generated always as ((payload->>'id')::uuid) stored not null,
  add unique(space_id,entry_id), add check(id=payload->>'date' and payload ?& array['date','mood','text']);
alter table public.diary_comments add column entry_id uuid generated always as ((payload->>'entryId')::uuid) stored not null,
  add foreign key(space_id,entry_id) references public.mood_diaries(space_id,entry_id) on delete cascade;
alter table public.diary_reads add column entry_id uuid generated always as (id::uuid) stored not null,
  add foreign key(space_id,entry_id) references public.mood_diaries(space_id,entry_id) on delete cascade;
alter table public.qa_answers add check(id ~ '^[1-9][0-9]*$' and length(payload->>'text') between 1 and 1000);
alter table public.study_tasks add check(payload->>'owner' in ('me','shared'));
alter table public.fitness_active add check(id='current');
alter table public.study_sessions add check(id='current');
alter table public.meal_records add check(split_part(payload->>'path','/',1)=space_id::text and split_part(payload->>'path','/',2)=user_id::text);
alter table public.photos add check(split_part(payload->>'path','/',1)=space_id::text and split_part(payload->>'path','/',2)=user_id::text);

create function withu_private.stamp() returns trigger language plpgsql set search_path='' as $$
begin
  new.version := gen_random_uuid();
  new.updated_at := now();
  return new;
end $$;
do $$ declare t text;
begin
  foreach t in array withu_private.collections() loop
    execute format('create trigger stamp before update on public.%I for each row execute function withu_private.stamp()',t);
  end loop;
end $$;

-- Invoker rights: row policies remain in force inside both RPCs.
create function public.space_snapshot(known uuid default null) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare
  room public.spaces%rowtype;
  rows jsonb := '{}'::jsonb;
  items jsonb; t text;
begin
  select * into room from public.spaces where id=withu_private.my_space();
  if not found then return '{"unbound":true}'::jsonb; end if;
  if room.revision=known then return null; end if;
  foreach t in array withu_private.collections() loop
    execute format('select coalesce(jsonb_agg(jsonb_build_object(''id'',id,''user_id'',user_id,
      ''payload'',payload,''version'',version,''updated_at'',updated_at) order by created_at,id),''[]''::jsonb)
      from public.%I where space_id=$1',t) into items using room.id;
    rows := rows || jsonb_build_object(t,items);
  end loop;
  return jsonb_build_object('space',to_jsonb(room),'members',
    (select jsonb_agg(m) from public.members m where m.space_id=room.id),'rows',rows);
end $$;

-- Compare-and-swap for every changed item, including the timer and its credit in the same transaction.
create function public.space_commit(changes jsonb) returns void
language plpgsql security invoker set search_path='' as $$
declare
  room uuid := withu_private.my_space();
  ch jsonb; t text; owner_id uuid; rev uuid; affected integer;
begin
  if room is null or jsonb_array_length(changes)>500 then raise exception 'BAD_COMMIT'; end if;
  for ch in select value from jsonb_array_elements(changes) loop
    t := ch->>'table';
    if t is null or not (t=any(withu_private.collections())) then raise exception 'BAD_TABLE'; end if;
    owner_id := coalesce((ch->>'user_id')::uuid,auth.uid());
    rev := (ch->>'version')::uuid;
    if ch->>'op'='delete' then
      execute format('delete from public.%I where space_id=$1 and user_id=$2 and id=$3 and version=$4', t)
        using room,owner_id,ch->>'id',rev;
    elsif rev is null then
      execute format('insert into public.%I(space_id,user_id,id,payload) values($1,$2,$3,$4) on conflict do nothing',t)
        using room,owner_id,ch->>'id',ch->'payload';
    else
      execute format('update public.%I set payload=$5 where space_id=$1 and user_id=$2 and id=$3 and version=$4', t)
        using room,owner_id,ch->>'id',rev,ch->'payload';
    end if;
    get diagnostics affected = row_count;
    if affected<>1 then raise exception 'STALE_OR_FORBIDDEN'; end if;
  end loop;
end $$;

revoke all on function public.manage_space(text,text,date,text,text), public.space_snapshot(uuid), public.space_commit(jsonb) from public,anon;
grant execute on function public.manage_space(text,text,date,text,text), public.space_snapshot(uuid), public.space_commit(jsonb) to authenticated;

-- Only the room revision is needed to invalidate a snapshot, including after DELETE.
-- No personal record contents need to travel on a public channel.
do $$ begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') then
    alter publication supabase_realtime add table public.spaces;
  end if;
end $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('withu','withu',false,2097152,array['image/webp','image/jpeg','image/png']);

-- Paths are space UUID / uploader UUID / purpose / random filename.
create policy withu_media_read on storage.objects for select to authenticated using(
  bucket_id='withu' and split_part(name,'/',1)=(select withu_private.my_space())::text
  and (split_part(name,'/',3)<>'background' or split_part(name,'/',2)=(select auth.uid())::text)
);
create policy withu_media_create on storage.objects for insert to authenticated with check(
  bucket_id='withu' and split_part(name,'/',1)=(select withu_private.my_space())::text
  and split_part(name,'/',2)=(select auth.uid())::text and split_part(name,'/',3) in ('meal','photo','avatar','background')
);
create policy withu_media_remove on storage.objects for delete to authenticated using(
  bucket_id='withu' and split_part(name,'/',1)=(select withu_private.my_space())::text
  and split_part(name,'/',2)=(select auth.uid())::text
);
commit;
