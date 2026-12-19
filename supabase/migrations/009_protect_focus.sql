-- Reject old full-day replacements atomically, including the timer update in
-- space_commit. Workouts are editable. Settled tomato intervals are immutable.
begin;
create or replace function withu_private.protect_focus()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare
  prev jsonb := '{}';
  incoming jsonb := '{}';
  before_list jsonb;
  after_list jsonb;
begin
  if tg_op <> 'INSERT' then prev := old.payload; end if;
  if tg_op = 'DELETE' then
    if exists (select 1 from jsonb_array_elements(prev->'sessions') s where s->>'id' like 'timer/%') then
      raise exception 'FOCUS_REFRESH_REQUIRED';
    end if;
    return old;
  end if;
  incoming := new.payload;
  if tg_table_name = 'study_sessions' then
    -- Older clients pause a running timer without appending its current range.
    if prev->>'mode'='focus' and prev->>'status'='running'
      and incoming->>'status'='paused' and prev->>'id'=incoming->>'id'
      and prev->>'startedAt' is not null
      and not exists (select 1 from jsonb_array_elements(incoming->'ranges') r
                      where r->0=prev->'startedAt') then
      raise exception 'FOCUS_REFRESH_REQUIRED';
    end if;
    return new;
  end if;

  before_list := coalesce(prev->'sessions','[]'::jsonb);
  after_list := coalesce(incoming->'sessions','[]'::jsonb);
  if jsonb_typeof(after_list) <> 'array'
    or (jsonb_array_length(before_list)>0 and not (incoming ? 'sessions'))
    or exists (
      select 1 from jsonb_array_elements(before_list) s
      where s->>'id' like 'timer/%' and not exists (
        select 1 from jsonb_array_elements(after_list) n where n=s
      )
    )
    or (coalesce((incoming->>'pomodoroCount')::int,0) > coalesce((prev->>'pomodoroCount')::int,0)
        and not (incoming ? 'sessions')) then
    raise exception 'FOCUS_REFRESH_REQUIRED';
  end if;
  return new;
end $$;
revoke all on function withu_private.protect_focus() from public, anon, authenticated;
drop trigger if exists protect_focus_day on public.study_days;
create trigger protect_focus_day before insert or update of payload on public.study_days
  for each row when (new.id ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
  execute function withu_private.protect_focus();
-- Do not interfere with cascades when a space or member is removed.
drop trigger if exists protect_focus_delete on public.study_days;
create trigger protect_focus_delete before delete on public.study_days
  for each row when (pg_trigger_depth()=0 and old.id ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
  execute function withu_private.protect_focus();
drop trigger if exists protect_focus_pause on public.study_sessions;
create trigger protect_focus_pause before update of payload on public.study_sessions
  for each row execute function withu_private.protect_focus();
commit;
