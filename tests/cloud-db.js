import { PGlite } from '@electric-sql/pglite'
import { readFile } from 'node:fs/promises'

export const [alice, bob, eve] = [1,2,3].map(i => '00000000-0000-4000-8000-00000000000' + i)
export async function createDb() {
  const db = new PGlite()
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create schema storage;
    grant usage on schema storage, auth to authenticated;
    create table auth.users(id uuid primary key,created_at timestamptz default now());
    insert into auth.users values ('${alice}'),('${bob}'),('${eve}');
    create function auth.uid() returns uuid language sql stable as $$
      select current_setting('app.user_id')::uuid
    $$;
    create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects(bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant select,insert,delete on storage.objects to authenticated;
  `)
  await db.exec(await readFile(new URL('../supabase/migrations/001_with_u.sql',import.meta.url),'utf8'))
  await db.exec(await readFile(new URL('../supabase/migrations/002_daily_and_profiles.sql',import.meta.url),'utf8'))
  await db.exec(await readFile(new URL('../supabase/migrations/004_partner_period.sql',import.meta.url),'utf8'))
  await db.exec(await readFile(new URL('../supabase/migrations/009_protect_focus.sql',import.meta.url),'utf8'))
  await db.exec(await readFile(new URL('../supabase/migrations/010_space_months.sql',import.meta.url),'utf8'))
  await db.exec('set role authenticated')
  return db
}
export async function asUser(db, user, sql, args=[]) {
  return db.transaction(async tx => {
    await tx.query("select set_config('app.user_id',$1,true)",[user])
    return (await tx.query(sql,args)).rows
  })
}
export async function rpc(db, user, name, args={}) {
  const keys = {manage_space:['action','nick','since_day','invite','photo','gender_value'],space_snapshot:['known'],space_months:['known','tags'],space_commit:['changes']}[name]
  if (!keys) throw Error('unknown RPC')
  const stmt = 'select public.' + name + '(' + keys.map((_,i)=>'$'+(i+1)).join(',') + ') as value'
  return (await asUser(db,user,stmt,keys.map(k=>(k==='changes'||k==='tags')?JSON.stringify(args[k]):args[k]??null)))[0].value
}
