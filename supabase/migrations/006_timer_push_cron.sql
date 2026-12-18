-- Deploy the Edge Function and set the two Vault entries before enabling delivery.
begin;
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

create function withu_private.dispatch_timer_push() returns void
language plpgsql security definer set search_path='' as $$
declare
  base_url text;
  cron_secret text;
begin
  if not exists(select 1 from withu_private.due_timer_pushes) then return; end if;
  select decrypted_secret into base_url from vault.decrypted_secrets where name='withu_push_project_url';
  select decrypted_secret into cron_secret from vault.decrypted_secrets where name='withu_push_cron_secret';
  if base_url is null or base_url !~ '^https://[a-z0-9]+[.]supabase[.]co$'
    or cron_secret is null or length(cron_secret)<32 then raise exception 'PUSH_NOT_CONFIGURED'; end if;
  perform net.http_post(url:=base_url || '/functions/v1/timer-push',
    headers:=jsonb_build_object('Content-Type','application/json','x-withu-cron',cron_secret),
    body:='{}'::jsonb,timeout_milliseconds:=25000);
end $$;
revoke all on function withu_private.dispatch_timer_push() from public,anon,authenticated;
select cron.schedule('withu-timer-push','5 seconds','select withu_private.dispatch_timer_push();');
commit;
