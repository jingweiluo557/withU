-- Upgrade after 001. Do not infer a member's gender from their role.
begin;
alter table public.members add column gender text check (gender in ('female','male'));
alter table public.spaces add column paired_on date;

alter function public.manage_space(text,text,date,text,text) set schema withu_private;
revoke all on function withu_private.manage_space(text,text,date,text,text) from public,anon,authenticated;
create function public.manage_space(action text, nick text default null, since_day date default null,
  invite text default null, photo text default null, gender_value text default null)
returns text language plpgsql security definer set search_path='' as $$
declare token text;
begin
  token := withu_private.manage_space(action,nick,since_day,invite,photo);
  if action in ('create','join','profile') and gender_value is not null then
    update public.members set gender=gender_value where user_id=auth.uid();
  end if;
  return token;
end $$;
revoke all on function public.manage_space(text,text,date,text,text,text) from public,anon;
grant execute on function public.manage_space(text,text,date,text,text,text) to authenticated;

-- Additional restrictive rules retain the existing ownership and room policies.
create function withu_private.can_record_period() returns boolean language sql stable security invoker
set search_path='' as $$
  select exists(select 1 from public.members where user_id=auth.uid() and gender='female')
$$;
revoke all on function withu_private.can_record_period() from public,anon;
grant execute on function withu_private.can_record_period() to authenticated;
do $$
declare t text; allowed text;
begin
  foreach t in array array['period_records','special_days'] loop
    allowed := '(select withu_private.can_record_period())';
    if t='special_days' then allowed:=allowed || ' or payload->>''type'' is distinct from ''生理期'''; end if;
    execute format('create policy period_add on public.%I as restrictive for insert to authenticated with check (%s)',t,allowed);
    execute format('create policy period_edit on public.%I as restrictive for update to authenticated using (%s) with check (%s)',t,allowed,allowed);
    execute format('create policy period_remove on public.%I as restrictive for delete to authenticated using (%s)',t,allowed);
  end loop;
end $$;

create table withu_private.question_bank (
  position integer primary key check(position>0),
  prompt text not null unique
);
alter table withu_private.question_bank enable row level security;
revoke all on withu_private.question_bank from public,anon,authenticated;
insert into withu_private.question_bank(position,prompt)
select ordinal::int,prompt from jsonb_array_elements_text($bank$
[
  "今天发生了哪件小事，让你第一反应就是想告诉我？",
  "如果今晚有两小时只属于我们，你想怎么过？",
  "你还记得第一次发现我在偷偷关心你，是哪一刻吗？",
  "最近哪一次聊天让你觉得特别放松？",
  "要是明早能叫醒我吃早餐，你会准备什么？",
  "我们之间哪个只有彼此才懂的梗，最值得写进词典？",
  "忙了一天回到家，你最想被怎样迎接？",
  "如果可以把我们共同度过的一分钟装进瓶子，你会选哪一分钟？",
  "上一次你因为我笑出声，是在什么时候？",
  "哪一种天气最适合我们去散步？想走去哪儿？",
  "你小时候最爱的零食，愿意分给我几口？",
  "有哪句话你想多听我说几次？",
  "如果我们一起开一家小店，招牌上会写什么？",
  "最近有没有一个难题，你希望我陪你一起想想？",
  "翻一翻相册，哪张不起眼的合照最让你心动？",
  "如果把今天的我们画成两只动物，会是什么样？",
  "你希望我们周末保留一个怎样的小习惯？",
  "我做过哪件自己都忘了的小事，你却一直记得？",
  "累到不想说话时，我做什么会让你更自在？",
  "挑一个我们都没试过的活动，你想先挑战什么？",
  "在认识我之前，你觉得自己会喜欢上怎样的人？",
  "如果能在对方的童年客串一天，你想和小小的我做什么？",
  "最想带我去你家乡的哪条街？第一站吃什么？",
  "明天想和我交换哪一张生活照？",
  "你觉得我什么时候最像个小朋友？",
  "如果今天能收到一张手写纸条，你希望上面写什么？",
  "最近你完成的哪件小事最希望被我看见？",
  "给我们一起走过的这段日子起个电影名字吧。",
  "哪一种味道会让你一下子想起我？",
  "我们怎样庆祝一个普普通通的星期三？",
  "当计划突然被打乱时，我怎么做能让你安心？",
  "你偷偷学会过我的哪个口头禅？",
  "想和我一起学会哪一道拿手菜？",
  "如果要给一年后的我们寄包裹，你会放进哪三样东西？",
  "哪一次分别让你特别期待下一次见面？",
  "这周你最想给自己放哪一件事的假？",
  "你觉得我们互补得最好的是哪一点？",
  "你会把我推荐给你的哪部作品介绍给朋友？",
  "如果我们一起坐一趟慢火车，窗外最好是什么风景？",
  "你什么时候会希望我给一点建议，什么时候只想让我听？",
  "我们哪一次没按计划走，却意外地很开心？",
  "要给我的笑声配一种乐器，你会选哪一种？",
  "有哪件小事你想学着交给我，不用自己扛？",
  "你记忆中的第一次约会，哪个细节最清楚？",
  "最近看到的什么颜色很适合我？",
  "如果交换一天歌单，你希望我先听哪一首？",
  "你想把家里哪一个角落布置成我们的专属小天地？",
  "有哪一种陪伴，就算隔着屏幕也能让你觉得很近？",
  "你觉得我最适合在哪个季节过生日？为什么？",
  "今天想对我说一声谢谢，是为了什么？",
  "如果约会预算只有二十元，你会怎么安排？",
  "最近有没有一件看似很小、其实很需要勇气的事？",
  "我做什么动作时，你最想伸手抱抱我？",
  "选一张我们看过的风景当明信片，你会写什么？",
  "你小时候最期待长大后能做的事，现在实现了吗？",
  "想为我们发明一个什么样的暗号，表示“我需要你”？",
  "哪件你习以为常的事，是遇见我之后才有的？",
  "如果今天轮到我替你许愿，你猜我会许什么？",
  "想和我一起看一次日出，还是追一场晚霞？去哪里？",
  "你最喜欢我们相处时哪一种安静？",
  "假如可以为我设计一天假期，你会怎么安排？",
  "你最希望我们吵架时彼此记得哪条约定？",
  "最近哪个瞬间让你觉得自己正在变成喜欢的样子？",
  "有哪座城市你想和我住一个月，像当地人一样生活？",
  "我们最有默契地同时说过什么？",
  "如果养一盆代表我们的小植物，你想给它取什么名字？",
  "你觉得我认真起来的时候，哪一点最可爱？",
  "哪一件小事能让你在赶时间的早晨也有个好心情？",
  "如果用三个表情记录今天的我们，你会发哪三个？",
  "希望我在你忙碌时怎样联系你，既贴心又不打扰？",
  "你最想和我一起学哪项运动？打算怎么开始？",
  "如果我们录一期播客，第一期想聊什么？",
  "你上一次很想见我却没说出口，是什么时候？",
  "有没有一种仪式感你一直喜欢，却还没试过？",
  "哪一个我记住的细节，会让你觉得被放在心上？",
  "如果你能为我们的相册加一句封面文案，会写什么？",
  "最近有什么想法，你希望我先别评价，听完再说？",
  "你觉得我们最像哪一种甜品组合？",
  "如果明天一起做一件好事，你想做什么？",
  "我们各自独处的时间里，你最喜欢做什么？",
  "最想和我一起听一场谁的演唱会？",
  "哪一个生活小窍门是你想教给我的？",
  "你会怎么向小时候的自己介绍现在的我？",
  "一次很平常的拥抱，在哪个时刻变得很重要？",
  "如果可以让某一段路变长一点，你会选我们走过的哪一段？",
  "最近有什么让你从紧张慢慢放松下来？",
  "我们之间哪一次坦白，让你觉得关系更近了？",
  "想和我一起拍一组什么主题的照片？",
  "如果能去对方的梦里玩，你想带什么礼物？",
  "你觉得我更像清晨的第一杯水，还是夜里的小灯？为什么？",
  "下次见面，最想牵着我的手去做什么？",
  "你最想让我认识你生活里的哪位朋友？",
  "有没有一个决定，你想跟我一起慢慢商量？",
  "如果一起制定一个不花钱的周末计划，你有什么点子？",
  "最近哪件事情让你有点想家？",
  "你觉得我们最值得保留下来的聊天习惯是什么？",
  "如果我今天心情不好，你会带我去哪里坐一会儿？",
  "我们有哪些不同，你反而希望一直保留？",
  "哪一句夸奖，你一直想认真地送给我？",
  "要给未来的家选一种常驻的香气，你想选什么？",
  "你最想和我一起重温哪个假期？",
  "如果我们一起做一本菜谱，第一页要写哪道菜的故事？",
  "你觉得自己表达想念时，最容易被我忽略的信号是什么？",
  "我最近有什么变化，是你很想说给我听的？",
  "如果我们有一个专属节日，你会把它定在哪一天？",
  "想到明年的今天，你希望我们正在一起做什么？",
  "什么事情让你发现，原来我们已经很了解彼此了？",
  "你希望下次意见不同时，我们先问对方什么问题？",
  "如果能把一段语音永久收藏，你想听我说什么？",
  "这个月有没有一个小目标，想请我陪你一起完成？",
  "你最想给我们经常去的哪个地方起个别名？",
  "最近哪天的天空，你特别想让我也看到？",
  "你觉得相处中最可爱的“小麻烦”是什么？",
  "为我们下一次旅行挑一种交通工具，你会选什么？",
  "如果今晚能在床头放一本一起读的书，你会选哪一本？",
  "哪一个时刻，你会觉得两个人一起做家务也挺浪漫？",
  "你觉得自己在哪件事上，越来越愿意依赖我了？",
  "如果给今天的彼此颁一个奖，奖项叫什么？",
  "接下来的日子里，想和我多做什么、少做什么？",
  "回看我们写下的答案，哪一条让你重新认识了我？"
]
$bank$::jsonb) with ordinality as q(prompt,ordinal);

create table public.daily_questions (
  space_id uuid not null references public.spaces on delete cascade,
  day_no integer not null check(day_no>0), published_on date not null, prompt text not null,
  primary key(space_id,day_no), unique(space_id,published_on)
);
alter table public.daily_questions enable row level security;
revoke all on public.daily_questions from public,anon,authenticated;
grant select on public.daily_questions to authenticated;
create policy published_to_pair on public.daily_questions for select to authenticated
  using(space_id=(select withu_private.my_space()) and published_on <= (now() at time zone 'Asia/Shanghai')::date);
create trigger question_arrived after insert on public.daily_questions
  for each row execute function withu_private.bump_revision();

-- Idempotent. Each date gets its own saved text, even after a full bank cycle.
create function withu_private.publish_questions(target uuid default null) returns void
language sql security definer set search_path='' as $$
  insert into public.daily_questions(space_id,day_no,published_on,prompt)
  select s.id,n,s.paired_on+(n-1),b.prompt
  from public.spaces s
  cross join lateral generate_series(
    coalesce((select max(q.day_no) from public.daily_questions q where q.space_id=s.id),0)+1,
    1+((now() at time zone 'Asia/Shanghai')::date-s.paired_on)
  ) as series(n)
  join withu_private.question_bank b on b.position=1+mod(n-1,(select count(*)::int from withu_private.question_bank))
  where (target is null or target=s.id) and s.paired_on is not null
  on conflict do nothing
$$;
revoke all on function withu_private.publish_questions(uuid) from public,anon,authenticated;

create function withu_private.begin_pair() returns trigger language plpgsql security definer set search_path='' as $$
begin
  update public.spaces set paired_on=coalesce(paired_on,(now() at time zone 'Asia/Shanghai')::date)
    where id=new.space_id;
  perform withu_private.publish_questions(new.space_id);
  return new;
end $$;
revoke all on function withu_private.begin_pair() from public,anon,authenticated;
create trigger partner_joined after insert on public.members for each row
  when (new.role='partner') execute function withu_private.begin_pair();

-- Old memberships did not store the join time. Use the earliest possible date
-- for a pair, not their anniversary and not the constantly changing last_active.
update public.spaces s set paired_on=(greatest(s.created_at,u.created_at) at time zone 'Asia/Shanghai')::date
from public.members m join auth.users u on u.id=m.user_id
where m.role='partner' and m.space_id=s.id and s.paired_on is null;
select withu_private.publish_questions();

-- A missed cron run is repaired by the next member read. The client supplies no dates.
create function withu_private.ensure_today() returns void language plpgsql security definer set search_path='' as $$
declare room uuid:=withu_private.my_space();
begin
  if room is not null and exists(select 1 from public.spaces where id=room and paired_on is not null)
    and not exists(select 1 from public.daily_questions where space_id=room and published_on=(now() at time zone 'Asia/Shanghai')::date)
  then perform withu_private.publish_questions(room); end if;
end $$;
revoke all on function withu_private.ensure_today() from public,anon;
grant execute on function withu_private.ensure_today() to authenticated;
alter function public.space_snapshot(uuid) set schema withu_private;
grant execute on function withu_private.space_snapshot(uuid) to authenticated;
create function public.space_snapshot(known uuid default null) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare result jsonb;
begin
  perform withu_private.ensure_today();
  result:=withu_private.space_snapshot(known);
  if result is null or result?'unbound' then return result; end if;
  return jsonb_set(result,'{rows,daily_questions}',coalesce(
    (select jsonb_agg(to_jsonb(q) order by day_no) from public.daily_questions q where space_id=withu_private.my_space()),
    '[]'::jsonb));
end $$;
revoke all on function public.space_snapshot(uuid) from public,anon;
grant execute on function public.space_snapshot(uuid) to authenticated;

-- Keys 1..30 remain reserved for earlier answers and explicit legacy imports.
-- A daily answer uses YYYYMMDD, always matched to the published date for this room.
create policy published_answers on public.qa_answers as restrictive for insert to authenticated
  with check (id ~ '^([1-9]|[12][0-9]|30)$' or exists(
    select 1 from public.daily_questions q where q.space_id=qa_answers.space_id
      and to_char(q.published_on,'YYYYMMDD')=qa_answers.id
  ));
notify pgrst, 'reload schema';
commit;
