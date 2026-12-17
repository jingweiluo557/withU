-- Supabase hosted pg_cron. 16:00 UTC is midnight in Shanghai.
begin;
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('withu-shanghai-midnight','0 16 * * *',
  'select withu_private.publish_questions();');
commit;
