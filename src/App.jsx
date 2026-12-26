import {JournalHost} from './components/Journal.jsx'
import { TimerFloat } from './components/TimerFloat.jsx'
import { useViewportInsets } from './hooks/useViewportInsets.js'
import { useSpace } from './context/SpaceContext.jsx'
import { LocalAdapter } from './adapters/LocalAdapter.js'
import { useEffect, useRef, useState } from 'react'
import { Check, Compass, Heart, House, NotebookPen, Sparkles, UsersRound } from 'lucide-react'
import { Home } from './components/Home.jsx'
import { MoodDiary } from './components/MoodDiary.jsx'
import { DiaryComposer } from './components/MoodPicker.jsx'
import { Album, Discover, Us, WishList } from './components/OtherPages.jsx'
import { MoodFace } from './components/Illustrations.jsx'
import { Sheet } from './components/Sheet.jsx'
import { useDiary } from './context/DiaryContext.jsx'
import { dateKey } from './lib/diary.js'
import { SweetQA } from './components/qa/SweetQA.jsx'
import { useQa } from './context/QaContext.jsx'
import { useAppRoute } from './hooks/useAppRoute.js'
import { DailyRecord } from './components/daily/DailyRecord.jsx'
import { useDaily } from './context/DailyContext.jsx'
import { useFitness } from './context/FitnessContext.jsx'

const TABS = [
  { id: 'home', label: '首页', icon: House },
  { id: 'daily', label: '记录', icon: NotebookPen },
  { id: 'discover', label: '发现', icon: Compass },
  { id: 'us', label: '我们', icon: UsersRound },
]

function Feedback({ onDone, notify }) {
  const room=useSpace()
  const [text, setText] = useState('')
  return <form className="feedback-form" onSubmit={async (e) => { e.preventDefault(); if (!text.trim()) return; if(room.cloud){if(await room.put('feedback',crypto.randomUUID(),{text:text.trim()})){onDone();notify('建议已保存到个人空间。')}return} try { LocalAdapter.setItem('with-u.feedback.v1', text.trim()); onDone(); notify('建议已保存到本机，谢谢你的小心意 ♡') } catch { notify('本机存储暂时不可用，请稍后重试。') } }}><label htmlFor="feedback">你的小建议</label><textarea id="feedback" placeholder="有什么想法，都可以说给我们听……" rows={5} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)}/><p className="local-hint">{room.cloud?'仅保存至本人账号，不会自动发送给开发者。':'当前为本地体验版，建议仅保存到此浏览器。'}</p><button type="submit" className="primary-button" disabled={!text.trim()}>保存建议<Heart size={15}/></button></form>
}

export function App() {
  useViewportInsets()
  const { path, navigate } = useAppRoute()
  useEffect(()=>{
    const openTimer = event => { if (event.data?.type === 'open-timer') navigate('/daily/focus') }
    const openNotice = event => {
      const data = event.data
      if (data?.type !== 'open-notice') return
      const id = typeof data.questionId==='string' && /^[A-Za-z0-9_-]{1,120}$/.test(data.questionId) ? data.questionId : null
      navigate(data.kind==='question' && id ? '/qa/'+id : '/')
    }
    navigator.serviceWorker?.addEventListener('message',openTimer)
    navigator.serviceWorker?.addEventListener('message',openNotice)
    return () => {
      navigator.serviceWorker?.removeEventListener('message',openTimer)
      navigator.serviceWorker?.removeEventListener('message',openNotice)
    }
  },[navigate])
  const isQa = path === '/qa' || path.startsWith('/qa/')
  const isDaily = path === '/daily' || path.startsWith('/daily/')
  const tab=isDaily ? 'daily' : TABS.find(item=>'/'+item.id===path)?.id || 'home'
  const diary=path==='/diary/list'?'list':path==='/diary'?'calendar':null
  const setDiary=view=>navigate(view==='list'?'/diary/list':view?'/diary':'/')
  const [composer, setComposer] = useState(null)
  const [placeholder, setPlaceholder] = useState(null)
  const [toast, setToast] = useState('')
  const timer = useRef(null)
  const { storageError } = useDiary()
  const { storageError: qaStorageError,questions } = useQa()
  const latestQuestion=questions.at(-1)?.date
  const lastQuestion=useRef(latestQuestion)
  const { storageError: dailyStorageError, notice } = useDaily()
  const { storageError: fitnessStorageError } = useFitness()
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => { setPlaceholder(null); setComposer(null) }, [path])
  const notify = (message) => { clearTimeout(timer.current); setToast(message); timer.current = setTimeout(() => setToast(''), 3500) }
  useEffect(()=>{
    if(latestQuestion && latestQuestion!==lastQuestion.current){
      notify('今日一问已送达，去甜蜜小问答看看吧 ♡')
      lastQuestion.current=latestQuestion
    }
  },[latestQuestion])
  useEffect(() => { if (notice) notify(notice.message) }, [notice])
  const setTab = id => navigate(id==='home'?'/':'/'+id)
  const openDiary = (view='calendar')=>setDiary(view)
  const openQa = ()=>navigate('/qa')
  const openDaily = ()=>navigate('/daily')
  const onWrite = (date = dateKey(new Date()), edit = false) => setComposer({ date, edit })
  const openPlaceholder = (title, description, type = 'coming') => setPlaceholder({ title, description, type })
  const shared = { openDiary, openQa, openDaily, openPlaceholder, notify }
  return <><div className="desktop-decoration decoration-left" aria-hidden="true"><span className="handwritten">life is better</span><span>with you.</span><svg viewBox="0 0 180 70"><path d="M10 38q70 30 148-8m-30-9q12-24 23-9c14-13 30 1 11 17l-14 10-20-18Z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg><p>把平凡的日子<br/>过成我们的纪念日。</p></div><div className="desktop-decoration decoration-right" aria-hidden="true"><span className="decoration-spark">✧</span><span className="handwritten">a place for<br/>our little moments.</span><span className="vertical-note">JUST US, AND ALL THE LITTLE THINGS.</span></div>
    <div className="app-shell"><div className="app-paper"/>{(storageError || qaStorageError || dailyStorageError || fitnessStorageError) && <div className="storage-warning" role="alert">{storageError || qaStorageError || dailyStorageError || fitnessStorageError}</div>}
      <main id="main-content">{isDaily ? <DailyRecord path={path} notify={notify} onFeedback={() => openPlaceholder('想听听你的声音', '', 'feedback')}/> : isQa ? <SweetQA path={path} notify={notify} onFeedback={() => openPlaceholder('想听听你的声音', '', 'feedback')}/> : diary ? <MoodDiary key={diary} initialView={diary} onBack={() => setDiary(null)} onWrite={onWrite} notify={notify}/> : path === '/album' ? <Album notify={notify}/> : tab === 'home' ? <Home {...shared} setTab={setTab} writeDiary={() => onWrite()}/> : tab === 'discover' ? <Discover {...shared}/> : <Us {...shared}/>}</main>
    </div>
    <nav className="bottom-nav" aria-label="主导航">{TABS.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => setTab(id)} className={tab === id ? 'active' : ''} aria-current={tab === id ? 'page' : undefined}><span className="nav-icon"><Icon size={21} strokeWidth={tab === id ? 1.9 : 1.5}/>{tab === id && <span className="nav-dot"/>}</span><span>{label}</span></button>)}</nav>
    <TimerFloat path={path}/><JournalHost key={path}/>
    {composer && <DiaryComposer key={composer.date} {...composer} onClose={() => setComposer(null)} onSaved={() => { setComposer(null); notify('这份心情已收藏，日历和日记都更新啦 ♡') }}/>}
    {placeholder && <Sheet title={placeholder.title} subtitle={placeholder.type === 'coming' ? '一点点期待，正在发芽。' : undefined} onClose={() => setPlaceholder(null)}>{placeholder.type === 'wish' ? <WishList notify={notify}/> : placeholder.type === 'feedback' ? <Feedback onDone={() => setPlaceholder(null)} notify={notify}/> : <div className="coming-soon"><div className="coming-moods"><MoodFace mood="excited" size={70}/><Sparkles size={20}/></div><p>{placeholder.description}</p><span className="handwritten">good things take a little time.</span><button className="primary-button" onClick={() => setPlaceholder(null)}>好呀，一起期待<Heart size={15}/></button></div>}</Sheet>}
    <div className={`toast ${toast ? 'show' : ''}`} role="status" aria-live="polite">{toast && <><Check size={16}/><span>{toast}</span></>}</div>
  </>
}
