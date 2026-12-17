-- Keep periods on the female member's account, including entries made by her partner.
begin;

create function withu_private.can_assist_period(room_id uuid, owner_id uuid)
returns boolean language sql stable security invoker set search_path='' as $$
  select exists (
    select 1 from public.members actor
    join public.members recipient on recipient.space_id = actor.space_id
    where actor.space_id = room_id and actor.user_id = auth.uid()
      and actor.gender = 'male' and recipient.gender = 'female'
      and recipient.user_id = owner_id and actor.user_id <> recipient.user_id
  )
$$;
revoke all on function withu_private.can_assist_period(uuid,uuid) from public,anon;
grant execute on function withu_private.can_assist_period(uuid,uuid) to authenticated;

-- Extend both the ownership policies (001) and the gender checks (002).
-- Deletion and fitness special_days remain personal.
create policy assist_insert on public.period_records for insert to authenticated
  with check (withu_private.can_assist_period(space_id,user_id));
create policy assist_update on public.period_records for update to authenticated
  using (withu_private.can_assist_period(space_id,user_id))
  with check (withu_private.can_assist_period(space_id,user_id));

alter policy period_add on public.period_records
  with check ((select withu_private.can_record_period()) or withu_private.can_assist_period(space_id,user_id));
alter policy period_edit on public.period_records
  using ((select withu_private.can_record_period()) or withu_private.can_assist_period(space_id,user_id))
  with check ((select withu_private.can_record_period()) or withu_private.can_assist_period(space_id,user_id));

-- Two devices may both start a period before receiving the other's update.
create unique index one_open_period on public.period_records(space_id,user_id)
  where id <> 'preferences' and payload->>'end' is null;
commit;
