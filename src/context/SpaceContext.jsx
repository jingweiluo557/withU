import { GenderField } from '../components/GenderField.jsx'
import { useUpdateAvailable, reloadLatest } from '../hooks/useUpdateAvailable.js'
import { partnerLabel } from '../lib/profile.js'
import { LocalAdapter } from '../adapters/LocalAdapter.js'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { cloud, supabase, login, logout } from '../services/supabase.js'
import { SupabaseAdapter } from '../adapters/SupabaseAdapter.js'
import { changesFor, mutation } from '../adapters/model.js'
import { clearMedia, signedUrl } from '../services/media.js'
import { PEOPLE } from '../lib/diary.js'
import { CatAvatar, LetterScene } from '../components/Illustrations.jsx'
import { Heart, ArrowLeft, RefreshCw } from 'lucide-react'
import { dateKey } from '../lib/diary.js'
import './space.css'

const Space = createContext({cloud:false,people:PEOPLE,days:341})
export const useSpace = () => useContext(Space)
export const usePartnerLabel = () => useSpace().people.partner.label

function DemoSpace({children}) {
  const [gender,set]=useState(()=>{
    try {return LocalAdapter.getItem('with-u.demo.gender')==='male'?'male':'female'} catch {return 'female'}
  })
  const value=useMemo(()=>({
    cloud:false,days:341,
    people:{me:{...PEOPLE.me,gender},partner:{...PEOPLE.partner,label:partnerLabel(gender)}},
    setGender(next) { LocalAdapter.setItem('with-u.demo.gender',next);set(next) }
  }),[gender])
  return <Space.Provider value={value}>{children}</Space.Provider>
}
export function useImage(path) {
  const [state,set] = useState({})
  useEffect(()=>{
    if (!cloud || !path) return
    let alive=true
    const get=()=>signedUrl(path).then(url=>{if(alive)set({path,url})}).catch(()=>{if(alive)set({path,error:true})})
    get()
    const timer=setInterval(get,26*60000)
    window.addEventListener('online',get)
    return ()=>{alive=false;clearInterval(timer);window.removeEventListener('online',get)}
  },[path])
  return !cloud ? path : state.path===path ? state.url : ''
}
export function Avatar({owner,size=32,asleep=false,garden=false}) {
  const {people}=useSpace()
  const person=people[owner]
  const src=useImage(person?.avatar)
  return src ? <img className="member-image" width={size} height={size} src={src} alt={person.name}/>
    : <CatAvatar label={person.label} variant={person.color} size={size} asleep={asleep} garden={garden}/>
}

function Welcome({children}) {
  return <main className="app-shell connect-page"><section className="connect-inner">
    <div className="connect-logo"><Heart size={24} fill="currentColor"/> with u.</div>
    <div className="connect-art"><LetterScene/></div>{children}
  </section></main>
}
function Join({manage}) {
  const [step,set]=useState('')
  const [busy,wait]=useState(false)
  const [error,fail]=useState('')
  async function submit(event) {
    event.preventDefault()
    const {nick,since,invite,gender}=Object.fromEntries(new FormData(event.currentTarget))
    wait(true)
    try { await manage(step,{gender_value:gender,nick:nick.trim(),since_day:since,invite:invite?.trim().toUpperCase()}) }
    catch(e) { fail(e.message?.includes('INVALID_INVITE')?'邀请码不正确、已失效或空间已满。':'没有完成绑定，请检查昵称、日期和网络后重试。') }
    finally { wait(false) }
  }
  return <Welcome><span className="section-eyebrow">OUR LITTLE SPACE</span>
    <h1>{step==='create'?'给我们安个家。':step==='join'?'找到你的另一半。':'从这里，开始我们的故事。'}</h1>
    {!step ? <><button className="primary-button" onClick={()=>set('create')}>创建空间</button>
      <button className="cancel-button" onClick={()=>set('join')}>输入邀请码加入</button>
      <button className="text-button" onClick={logout}>换个账号</button></> :
      <form className="cloud-fields" onSubmit={submit}>
        <label>我的昵称<input name="nick" placeholder="怎么称呼你呢？" required maxLength={24}/></label>
        <GenderField/>
        {step==='create'?<label>在一起的第一天<input type="date" name="since" required defaultValue={dateKey(new Date())} max={dateKey(new Date())}/></label>
          : <label>12 位邀请码<input name="invite" autoCapitalize="characters" required pattern="[a-fA-F0-9]{12}" maxLength={12} placeholder="输入对方分享的邀请码"/></label>}
        <p>加入后，双方都能看到日记、照片、体重和生理期等记录。请只与信任的人绑定。</p>
        {error && <p role="alert">{error}</p>}
        <button className="primary-button" disabled={busy}>{busy?'正在连接…':step==='create'?'创建并生成邀请码':'加入空间'}</button>
        <button type="button" className="text-button" onClick={()=>{set('');fail('')}}><ArrowLeft size={14}/> 返回</button>
      </form>}</Welcome>
}

export function SpaceProvider({children}) {
  const [uid,setUid]=useState(undefined)
  const [error,fail]=useState('')
  useEffect(()=>{
    if(!supabase) return
    const {data}=supabase.auth.onAuthStateChange((event,session)=>{
      setUid(session?.user.id || null)
      if(!session) clearMedia()
      if(event==='INITIAL_SESSION' && /(?:error|error_description)=/.test(location.search+location.hash)) {
        fail('登录未完成，请重新授权。')
        history.replaceState(null,'',location.pathname)
      }
    })
    return ()=>data.subscription.unsubscribe()
  },[])
  if(!cloud) return <DemoSpace>{children}</DemoSpace>
  if(!supabase) return <Welcome>云端配置不完整，暂时无法登录。</Welcome>
  if(uid===undefined) return <Welcome>正在连接我们的小世界…</Welcome>
  if(!uid) return <Welcome><span className="section-eyebrow">A LITTLE LOVE, EVERY DAY</span>
    <h1>和你，把日子过成诗。</h1><p>用自己的账号登录，收藏只属于你们的日常。</p>
    <button className="primary-button" onClick={()=>login().catch(()=>fail('登录失败，请重试。'))}>使用 GitHub 登录</button>
    {error && <p role="alert">{error}</p>}</Welcome>
  return <Connected key={uid} uid={uid}>{children}</Connected>
}

function Connected({uid,children}) {
  const updateAvailable=useUpdateAvailable()
  const adapter=useMemo(()=>new SupabaseAdapter(supabase,uid),[uid])
  const [model,show]=useState(null)
  const [error,fail]=useState('')
  const [saving,wait]=useState(false)
  const [invitation,invite]=useState('')
  const latest=useRef(null)
  const queue=useRef(Promise.resolve())
  const writing=useRef(false)
  const alive=useRef(true)
  const lastVisit=useRef(0)
  const refresh=useCallback((force=false)=>{
    const run=async()=>{
      if(!alive.current) return false
      try {
        if (latest.current?.space && Date.now()-lastVisit.current>600000) {
          lastVisit.current=Date.now()
          await adapter.manage('visit')
        }
        const next=await adapter.read(force===true?null:latest.current?.space?.revision)
        if(!alive.current) return false
        if(next) {latest.current=next;show(next)}
        fail(previous=>previous.startsWith('同步暂时中断') || previous.startsWith('网络已断开')?'':previous)
        return true
      } catch { fail('同步暂时中断，当前内容可能不是最新的。'); return false }
    }
    queue.current=queue.current.then(run,run)
    return queue.current
  },[adapter])
  const room=model?.space?.id
  const role=model?.people?.me?.role
  const [online,showOnline]=useState({})
  useEffect(()=>{
    alive.current=true
    refresh()
    const offline=()=>fail('网络已断开，请联网后重试。')
    window.addEventListener('offline',offline)
    return ()=>{alive.current=false;window.removeEventListener('offline',offline)}
  },[refresh])
  useEffect(()=>room && role ? adapter.subscribe(room,()=>refresh(),role,showOnline) : undefined,[adapter,room,role,refresh])
  async function manage(action,fields) {
    const code=await adapter.manage(action,fields)
    if(code) invite(code)
    await refresh(true)
    return code
  }
  async function commit(changes) {
    if(!changes.length) return true
    if(writing.current) {fail('上一笔还在同步，请稍后再试。');return false}
    if(!navigator.onLine) {fail('当前离线，这次修改未保存。请联网后重试。');return false}
    writing.current=true;wait(true);fail('')
    try {
      // Older push triggers enqueue only these four kinds. Keep the original
      // kind in the payload for clients while skipping a quiet-hours push.
      const quiet=model.rows.study_days.find(r=>r.user_id!==model.uid&&r.id==='book/quiet/hours')?.payload
      const minute=Math.floor((Date.now()/60000+480)%1440)
      const silent=quiet?.enabled&&(quiet.from>quiet.to?minute>=quiet.from||minute<quiet.to:minute>=quiet.from&&minute<quiet.to)
      await adapter.write(!silent?changes:changes.map(c=>c.table==='notifications'&&['miss','morning','night','question'].includes(c.payload?.kind)?
        {...c,payload:{...c.payload,quietKind:c.payload.kind,kind:'quiet'}}:c))
      await refresh()
      return true
    } catch(e) {
      if(e.message?.includes('FOCUS_REFRESH_REQUIRED')) fail('已保护原有专注记录，请更新页面后重试。')
      else fail(e.message?.includes('STALE_OR_FORBIDDEN')?'记录已有变化或没有编辑权限，请核对后重试。':'未能确认保存结果，请刷新核对后重试。')
      await refresh(true)
      return false
    } finally {writing.current=false;wait(false)}
  }
  if(!model) return <Welcome>{error || '正在打开我们的小世界…'}{error && <><button onClick={()=>refresh(true)} className="primary-button">重试</button><button className="text-button" onClick={logout}>退出登录</button></>}</Welcome>
  if(model.unbound) return <Join manage={manage}/>
  const put=(table,id,payload,owner)=>commit([mutation(model,table,id,payload,owner)])
  const save=(section,next)=>commit(changesFor(model,section,next))
  const nudge=async(message,notify,details={})=>{
    if(!model.people.partner.user_id) return notify('邀请对方加入空间后就能提醒啦。')
    const saved=await put('notifications',crypto.randomUUID(),{...details,message,sentAt:Date.now()})
    if(saved)notify('已送达你们的空间 ♡')
    return saved
  }
  const retry=async()=>{const success=await refresh(true);if(success)fail('');return success}
  const value={...model,cloud:true,syncInterrupted:!!error,online,put,save,commit,refresh:retry,manage,nudge,saving,invitation,invite}
  return <Space.Provider value={value}>
    {(error||saving||updateAvailable) && <div className="cloud-status" role="status">
      {error || (saving?'正在同步…':'有新版本，请先保存正在编辑的内容')}
      {!saving && (updateAvailable || error.startsWith('已保护原有专注记录')
        ? <button onClick={reloadLatest}><RefreshCw size={14}/>更新页面</button>
        : error && <button onClick={retry}><RefreshCw size={14}/>刷新</button>)}
    </div>}
    {children}
  </Space.Provider>
}
