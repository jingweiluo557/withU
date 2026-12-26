-- Optional bandwidth optimisation. No extra tables, triggers or copies of records.
-- Both new functions run with the caller's existing row policies. The stable
-- helper reads the revision, month manifests and contents in one MVCC snapshot.
begin;
create or replace function withu_private.read_months(known uuid, tags jsonb)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare
  room public.spaces%rowtype;
  parts jsonb := '{}'::jsonb;
  buckets jsonb;
  t text;
begin
  select * into room from public.spaces where id=withu_private.my_space();
  if not found then return '{"unbound":true}'::jsonb; end if;
  if room.revision=known then return null; end if;
  foreach t in array withu_private.collections() loop
    -- version changes on every edit. A missing bucket means its last row was deleted.
    execute format($query$
      with source as materialized (
        select to_char(created_at at time zone 'UTC','YYYY-MM') as month_key,
               id,user_id,version,updated_at,created_at,payload
          from public.%I where space_id=$1
      ), groups as (
        select month_key,encode(sha256(convert_to(string_agg(version::text,'' order by created_at,id,user_id),'UTF8')),'hex') as tag
          from source group by month_key
      )
      select coalesce(jsonb_agg(jsonb_build_array(g.tag,
        case when $2 ? g.tag then null else
          (select jsonb_agg(jsonb_build_object('id',s.id,'user_id',s.user_id,'version',s.version,
            'updated_at',s.updated_at,'payload',s.payload) order by s.created_at,s.id,s.user_id)
             from source s where s.month_key=g.month_key)
        end) order by g.month_key),'[]'::jsonb) from groups g
    $query$,t) into buckets using room.id,tags;
    parts:=parts||jsonb_build_object(t,buckets);
  end loop;
  return jsonb_build_object('space',to_jsonb(room),'members',
    (select jsonb_agg(m) from public.members m where m.space_id=room.id),
    'questions',(select coalesce(jsonb_agg(to_jsonb(q) order by day_no),'[]'::jsonb)
                   from public.daily_questions q where space_id=room.id),'parts',parts);
end $$;
revoke all on function withu_private.read_months(uuid,jsonb) from public,anon;
grant execute on function withu_private.read_months(uuid,jsonb) to authenticated;

create or replace function public.space_months(known uuid,tags jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
begin
  perform withu_private.ensure_today();
  return withu_private.read_months(known,tags);
end $$;
revoke all on function public.space_months(uuid,jsonb) from public,anon;
grant execute on function public.space_months(uuid,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
