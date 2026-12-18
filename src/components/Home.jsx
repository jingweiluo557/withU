import {useQa} from '../context/QaContext.jsx'
import { Avatar, useSpace } from '../context/SpaceContext.jsx'
import { DailyShortcuts } from './DailyShortcuts.jsx'
import { SpaceTools } from './SpaceTools.jsx'
import { ArrowUpRight, Bell, CalendarDays, Camera, Heart, MessageCircleHeart, MessageSquare, Sparkles, Sprout, Star, WandSparkles } from 'lucide-react'
import { CatAvatar, Flower, LetterScene, MoodFace } from './Illustrations.jsx'
import { useDiary } from '../context/DiaryContext.jsx'
import { dateKey } from '../lib/diary.js'

export function Home({ openDiary, openQa, openPlaceholder, writeDiary, notify, setTab }) {
  const room=useSpace()
  const todayQuestion=useQa().questions.at(-1)
  const {people,days,cloud}=room
  const partner=people.partner.label
  const visited=people.partner.last_active && dateKey(new Date(people.partner.last_active))===dateKey(new Date())
  const { entries } = useDiary()
  const todayEntry = entries.find((entry) => entry.date === dateKey(new Date()) && entry.author === 'me')
  return <div className="home-page page-enter">
    <header className="home-header"><a className="brand" href="#" onClick={(e) => e.preventDefault()} aria-label="with u 首页"><span className="brand-icon"><Heart size={23} strokeWidth={1.6}/><span>✦</span></span><div><span className="brand-name">with u<span className="brand-dot">.</span></span><span className="brand-subtitle">恋人空间</span></div></a><button className="feedback-button" onClick={() => openPlaceholder('想听听你的声音', '把建议写在这里，我们会把每一份心意认真收藏。', 'feedback')}><MessageSquare size={14}/>反馈</button></header>
    <section className="together-section" aria-label="情侣状态">
      <div className="couple-row"><svg className="couple-thread" viewBox="0 0 400 90" aria-hidden="true"><path d="M40 46C120-6 269 104 360 43" stroke="#d6a6a7" strokeWidth="1.5" strokeDasharray="4 6" fill="none"/></svg>
        <div className="person"><div className="avatar-ring"><Avatar owner="me" size={64}/><span className="online-dot"/></div><p>{cloud?'我':<>想{partner} <b>1</b> 天</>}</p><span className="person-name">{cloud?people.me.name:'Toooooast'}</span></div>
        <div className="days-pill"><span>在一起已经</span><div><strong>{days}</strong><span>天</span></div><Heart className="pill-heart" size={12} fill="currentColor"/></div>
        <div className="person"><div className="avatar-ring ginger"><Avatar owner="partner" size={64}/></div><p>{cloud?partner:<>想我 <b>0</b> 天</>}</p><span className="person-name">{cloud?people.partner.name:'Eaaaaaaat'}</span></div>
      </div>
      {(!cloud||people.partner.user_id) && <div className="partner-reminder"><span className="tiny-dot"/>{partner}{visited?'今天来过啦':'今天还没来呢'}<button onClick={() => cloud?room.nudge('今天也在想你，来看看吧',notify):notify('叮～想念已收好，等'+partner+'打开这个小世界。')}>提醒一下 <Bell size={11}/></button></div>}
      {cloud && <SpaceTools notify={notify} home/>}
    </section>
    <section className="home-story">
      <div className="story-heading"><span className="handwritten">a little love, every day</span><h1>和你，把日子过成诗<span>。</span></h1></div>
      <div className="illustration-wrap"><span className="story-stamp">FOR YOU<br/><Heart size={13}/><span>with love</span></span><LetterScene/><span className="hand-note">最好的地方，是你身旁 ♡</span></div>
      <div className="story-bottom"><span><span className="tiny-sparkle">✧</span> 我们的故事，慢慢写</span><div className="quick-tools"><button aria-label="打开心情日历" onClick={() => openDiary('calendar')}><CalendarDays size={16}/></button><button aria-label="打开心愿清单" onClick={() => openPlaceholder('一起完成的小心愿', '把想一起做的事写下来，未来我们慢慢实现。', 'wish')}><Heart size={16}/></button><button aria-label="打开相册" onClick={() => setTab('album')}><Camera size={16}/></button></div></div>
    </section>
    <DailyShortcuts/>
    <section className="little-things"><div className="section-title"><h2>一起做的小事<span>✿</span></h2><span>LITTLE THINGS, BIG LOVE</span></div>
      <div className="feature-grid">
        <button className="feature-card feature-uu" onClick={() => openPlaceholder('UU AI规划小助手', 'UU AI规划小助手正在开发中，敬请期待～')}><span className="feature-doodle"><Sprout size={32} strokeWidth={1.5}/><span className="doodle-spark">✧</span></span><div><span className="feature-caption">AI 规划小助手 <Sparkles size={10}/></span><h3>UU<span className="small-heart">♡</span></h3><p>把小期待安排进生活</p></div><ArrowUpRight className="feature-arrow" size={17}/></button>
        <button className="feature-card feature-diary" onClick={() => openDiary('calendar')}><span className="feature-doodle"><MoodFace mood="excited" size={32}/></span><div><span className="feature-caption">记录此刻的你</span><h3>心情日记</h3><p>每一种心情，都被看见</p></div><ArrowUpRight className="feature-arrow" size={17}/></button>
        <button className="feature-card feature-quiz" onClick={openQa} data-new-question={!!todayQuestion && !todayQuestion.answers.me}><span className="feature-doodle"><MessageCircleHeart size={32} strokeWidth={1.4}/></span><div><h3>甜蜜小问答</h3><p>{!todayQuestion?'等另一半加入':todayQuestion.answers.me?'今天的回答已收藏':'第 '+todayQuestion.id+' 天 · 今日一问'}</p></div><ArrowUpRight className="feature-arrow" size={17}/></button>
        <button className="feature-card feature-record" onClick={() => setTab('album')}><span className="feature-doodle"><Camera size={31} strokeWidth={1.4}/><Star size={12} className="camera-star"/></span><div><h3>相册</h3><p>收藏日常的小小闪光</p></div><ArrowUpRight className="feature-arrow" size={17}/></button>
      </div>
    </section>
    <button className="daily-invite" onClick={writeDiary}><span className="invite-flower"><Flower/></span><div><p>{todayEntry ? '今天的心情已收藏，再去看看吧' : '今天的你，是什么心情呀？'}</p></div><span className="invite-write">{todayEntry ? '去看看' : '写一笔'}<WandSparkles size={14}/></span></button>
    <footer className="home-footer"><span>♡</span> 好好生活，慢慢相爱 <span>♡</span></footer>
  </div>
}
