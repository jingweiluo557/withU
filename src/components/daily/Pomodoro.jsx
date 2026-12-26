import {PostButton} from '../PostDesk.jsx'
import { notificationPermission, requestTimerPermission } from '../../lib/timerReminders.js'
import {useFitness} from '../../context/FitnessContext.jsx'
import { useSpace, useImage } from '../../context/SpaceContext.jsx'
import { uploadImage, removeImage } from '../../services/media.js'
import { useTimerNow } from '../../hooks/useTimerNow.js'
import { PushSetting } from './PushSetting.jsx'
import { useMemo, useRef, useState } from 'react'
import { Bell, BellOff, Check, ChevronDown, Heart, ImagePlus, Pause, Play, RotateCcw, Settings2, Timer, Volume2 } from 'lucide-react'
import { useDaily } from '../../context/DailyContext.jsx'
import { BG_PRESETS, TIMER_MODES, DEFAULT_FOCUS_PRESETS, DEFAULT_BREAK_PRESETS, createTimer, formatMinutes, normalizePresets, presetsFor, progressPercent, readImage, elapsedSeconds, timerClock, timerSeconds, timerKind } from '../../lib/daily.js'
import { dateKey } from '../../lib/diary.js'
import { Sheet } from '../Sheet.jsx'
import { DailyHeader } from './DailyShared.jsx'

// Older saved timers can still finish a long break. New rounds use one break setting.
const modes = {focus:TIMER_MODES.focus, short:TIMER_MODES.short}

export function Pomodoro({ onBack, onFeedback, onGoal, notify }) {
  const { data, timerSettings, getDay, toggleTask, previewBell, startTimer, pauseTimer, resetTimer, completeTimer, linkTask, setPomodoroSettings, setBackground } = useDaily()
  const {fitness}=useFitness()
  const [minutes,changeMinutes]=useState('')
  const timer = useMemo(() => data.timer || createTimer(data.pomodoroSettings), [data.timer, data.pomodoroSettings])
  const now = useTimerNow(timer)
  const [sheet, setSheet] = useState(null)
  const [settings, setSettings] = useState(timerSettings)
  const [permission, setPermission] = useState(notificationPermission)
  const [asking, setAsking] = useState(false)
  const [soundHint, setSoundHint] = useState('')
  const [settingsError, setSettingsError] = useState('')
  const [uploading, setUploading] = useState(false)
  const imageInput = useRef(null)
  const elapsed = elapsedSeconds(timer, now)
  const up = Boolean(timer.countUp)
  const current = timerKind(timer)
  const seconds = timerSeconds(timer, now)
  const ratio = timer.totalSec ? Math.min(1, seconds / timer.totalSec) : seconds % 60 / 60
  const unsettled = timer.running || timer.status === 'paused'
  const today = dateKey(new Date())
  const study = getDay(today).study
  const tasks = study.tasks.filter(task=>task.owner!=='partner' && !task.deferred && !task.done && !task.workout && task.kind!=='fitness')
  const selected=getDay(unsettled?timer.recordDate:today).study.tasks.find(t=>t.id===timer.taskId && (unsettled || tasks.includes(t)))
  const linked = timer.mode==='focus' && timer.status==='completed' && getDay(timer.recordDate).study.tasks.find(t=>t.id===timer.taskId && !t.done && !t.deferred && !t.workout && t.kind!=='fitness' && t.owner!=='partner')
  const mode = TIMER_MODES[timer.mode]
  const room=useSpace()
  const custom = room.cloud ? data.pomodoroBg.includes('/') : data.pomodoroBg.startsWith('data:')
  const bgUrl=useImage(custom?data.pomodoroBg:null)
  async function changeBackground(path) {
    if(!await setBackground(path)) return false
    if(room.cloud && custom) await removeImage(data.pomodoroBg).catch(e=>notify(e.message))
    return true
  }
  const percent = progressPercent(study.focusedMin, study.targetMin)
  const time = timerClock(seconds)

  function editMinutes() {
    setSoundHint('');setSettingsError('')
    setPermission(notificationPermission())
    setSettings({...timerSettings,
      focusPresets:presetsFor(timerSettings,'focusMin'),
      breakPresets:presetsFor(timerSettings,'shortBreakMin')})
    setSheet({type:'settings'})
  }
  async function toggleNotifications(enabled) {
    if (!enabled) {
      setSettings(previous => ({...previous, notificationsEnabled:false}))
      return
    }
    setAsking(true)
    const result = await requestTimerPermission()
    setPermission(result)
    setSettings(previous => ({...previous, notificationsEnabled:result === 'granted'}))
    setAsking(false)
  }
  async function usePreset(minutes,field) {
    if(minutes===timerSettings[field]) return true
    if(await setPomodoroSettings({...timerSettings,[field]:minutes})) {
      setSheet(null)
      const label=field==='focusMin'?'专注':'休息'
      notify(unsettled?'下轮'+label+'已设为 '+minutes+' 分钟':label+'时长已设为 '+minutes+' 分钟')
    }
  }
  function chooseMode(value) {
    if (value === current) return
    if (unsettled) { setSheet({ type: 'reset', mode: value }); return }
    resetTimer(value)
  }
  function reset(value = current) {
    if (unsettled) setSheet({ type: 'reset', mode: value })
    else resetTimer(value)
  }
  async function upload(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploading(true)
    try { const image = room.cloud ? await uploadImage(room,file,'background') : await readImage(file); if (await changeBackground(image)) { setSheet(null); notify('把喜欢的风景，留给这一刻 ♡') } }
    catch (error) { notify(error.message) }
    finally { setUploading(false) }
  }

  async function saveSettings(event) {
    event.preventDefault()
    setSettingsError('')
    const next = { ...settings, countUpGoalMin:Number(settings.countUpGoalMin || 0) }
    for (const item of Object.values(modes)) next[item.field] = Number(next[item.field])
    for (const [key,fallback] of [['focusPresets',DEFAULT_FOCUS_PRESETS],['breakPresets',DEFAULT_BREAK_PRESETS]]) {
      const list = Array.isArray(next[key]) ? next[key].map(Number) : []
      if (list.length!==3 || list.some(n=>!Number.isInteger(n) || n<1 || n>180)) {
        setSettingsError('预设需为 1–180 分钟的整数，每组 3 个。')
        return
      }
      next[key]=normalizePresets(list,fallback)
    }
    if (await setPomodoroSettings(next)) { setSheet(null); notify('番茄钟设置已更新') }
  }

  // Legacy long-break timers keep their old layout; count-up has no countdown presets.
  const presetField = timer.mode==='long' ? null : current==='focus' ? 'focusMin' : current==='short' ? 'shortBreakMin' : null
  const presets = presetField ? presetsFor(timerSettings,presetField) : []
  const presetLabel = presetField==='focusMin' ? '专注' : '休息'
  const durations = presetField && <div className="focus-length">
    <small>{unsettled?'下轮'+presetLabel:presetLabel+'时长'} · {timerSettings[presetField]} 分钟</small>
    <div role="group" aria-label={'常用'+presetLabel+'时长'}>{presets.map((n,i)=>
      <button key={i} disabled={room.saving} aria-pressed={n===timerSettings[presetField]} onClick={()=>usePreset(n,presetField)}>{n} 分钟</button>
    )}<button aria-label={'自定义'+presetLabel+'时长'} aria-pressed={!presets.includes(timerSettings[presetField])}
      onClick={()=>{changeMinutes(String(timerSettings[presetField]));setSheet({type:'minutes',field:presetField})}}>自定义</button></div>
  </div>

  return <div className={`dr-page dr-focus-page dr-bg-${custom ? 'custom' : data.pomodoroBg}`} style={bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined}>
    <DailyHeader title="番茄专注" onBack={onBack} onFeedback={onFeedback} action={<button className="dr-background-button" onClick={() => setSheet({ type: 'background' })}><ImagePlus size={14}/>换背景</button>}/>
    <div className="dr-focus-body"><div className="dr-focus-tools"><span className="handwritten">a quiet moment to grow</span><div><button className="dr-small-icon" aria-label={timerSettings.soundEnabled ? '关闭结束铃声' : '开启结束铃声'} onClick={async () => { const enabled = !timerSettings.soundEnabled; if (await setPomodoroSettings({ ...timerSettings, soundEnabled: enabled })) notify(enabled ? '结束铃声已开启，开始专注后生效' : '结束铃声已关闭') }}>{timerSettings.soundEnabled ? <Bell size={16}/> : <BellOff size={16}/>}</button><button className="dr-small-icon" aria-label="设置番茄钟时长" onClick={editMinutes}><Settings2 size={16}/></button></div></div>
      <div className="timer-direction" role="group" aria-label="计时方式">
        <button aria-pressed={!up} onClick={()=>up && chooseMode('focus')}>倒计时</button>
        <button aria-pressed={up} onClick={()=>chooseMode('up')}>正向计时</button>
      </div>
      {!up && <div className="dr-timer-modes" role="group" aria-label="番茄钟模式">{Object.entries(modes).map(([id, item]) => <button key={id} className={id === current ? 'active' : ''} onClick={() => chooseMode(id)} aria-pressed={id === current}>{item.label}<span>{id===current && timer.mode==='long' ? timer.totalSec/60 : timerSettings[item.field]}分钟</span></button>)}</div>}
      <div className={`dr-timer-dial ${timer.running ? 'running' : ''}`}><svg viewBox="0 0 240 240" aria-hidden="true"><circle cx="120" cy="120" r="108" fill="#fffbf7b5" stroke="#ead8d1" strokeWidth="3"/><circle cx="120" cy="120" r="108" fill="none" stroke="#c8949e" strokeWidth="4" strokeLinecap="round" strokeDasharray={2 * Math.PI * 108} strokeDashoffset={2 * Math.PI * 108 * (1 - ratio)} transform="rotate(-90 120 120)"/><path d="m116 14 4 4 4-4" stroke="#d4b1a6" fill="none" strokeWidth="1.2"/></svg><div><Timer size={21} strokeWidth={1.25}/><span className="dr-timer-caption">{timer.status === 'completed' ? '这一段，已好好完成' : timer.running ? `${mode.label}中` : timer.status === 'paused' ? '暂停一下，也没关系' : '准备好，慢慢开始'}</span><strong role="timer" aria-label={up?"番茄钟已用时间":"番茄钟剩余时间"}>{time}</strong><Heart size={12}/></div></div>
      {!unsettled && durations}
      {timer.mode==='focus' && <button className="task-picker" aria-label="关联今日任务" disabled={unsettled} onClick={()=>setSheet({type:'picker'})}>
        <small>关联今日任务</small><b>{selected?.title || '不关联任务'}</b>{!unsettled && <ChevronDown size={16}/>}
      </button>}
      {fitness.active.me && <small>正在训练，结束训练后可以继续专注。</small>}
      <div className="dr-timer-controls"><button className="primary-button" disabled={room.saving||!!fitness.active.me} onClick={timer.running ? pauseTimer : startTimer}>{timer.running ? <Pause size={16}/> : <Play size={16}/>} {timer.running ? '暂停一下' : timer.status === 'paused' ? '继续专注' : timer.status === 'completed' ? '再来一轮' : up ? '开始正计时' : timer.mode === 'focus' ? '开始专注' : '开始休息'}</button><button className="dr-reset-button" onClick={() => reset()}><RotateCcw size={16}/>重置</button></div>
      <div className="dr-finish-line">{unsettled ? <button onClick={() => completeTimer(true)}>{up?'结束并保存':'提前结束并记录'} {Math.floor(elapsed / 60)} 分钟<Check size={12}/></button> : <span>{up?'按整分钟计入专注时长，暂停不计时。':'完成专注后，自动计入专注时长。'}</span>}</div>
      {linked && <button className="dr-dashed-add" onClick={()=>toggleTask(timer.recordDate,linked.id)}><Check size={15}/>确认完成 · {linked.title}</button>}
      {unsettled && durations}
      {timer.mode==='focus'&&<PostButton type="invite" label="邀请一起专注"/>}
      <section className="dr-focus-summary"><div><span>今天已经认真了 <b>{formatMinutes(study.focusedMin)}</b></span><button onClick={() => onGoal(today)}>目标 {formatMinutes(study.targetMin)}<Settings2 size={11}/></button></div><div className="dr-progress-track"><span style={{ width: `${percent}%` }}/></div><footer><span><Timer size={12}/>× {study.pomodoroCount}<small>完成番茄</small></span><span>{room.people.partner.label}也专注了 {formatMinutes(study.partnerFocusedMin)}<Heart size={11}/></span></footer></section>
    </div>
    {sheet?.type === 'background' && <Sheet title="选一片喜欢的风景" subtitle="背景会加上柔光，让每一秒都清楚可见。" onClose={() => setSheet(null)}><input ref={imageInput} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={upload} aria-label="上传番茄钟背景"/><button className="dr-upload-background" onClick={() => imageInput.current?.click()} disabled={uploading}><ImagePlus size={19}/>{uploading ? '正在收藏风景…' : '上传本地图片'}<span>{room.cloud?'自动压缩':'小于 1.5MB'}</span></button><div className="dr-background-options">{BG_PRESETS.map((background) => <button key={background.id} onClick={async () => { if (await changeBackground(background.id)) { setSheet(null); notify('专注的小风景已更换') } }} className={data.pomodoroBg === background.id ? 'active' : ''}><span className={`dr-background-swatch dr-bg-${background.id}`}>{background.id === data.pomodoroBg && <Check size={18}/>}</span>{background.label}</button>)}</div><button className="cancel-button" onClick={async () => { if (await changeBackground('default')) { setSheet(null); notify('已恢复粉白默认背景') } }}><RotateCcw size={13}/>恢复默认</button></Sheet>}
    {sheet?.type==='minutes' && <Sheet title={(unsettled?'下轮':'自定义')+(sheet.field==='focusMin'?'专注':'休息')+'时长'} onClose={()=>setSheet(null)}>
      <form className="dr-form" onSubmit={e=>{e.preventDefault();const value=Number(minutes);
        if(!Number.isInteger(value)||value<1||value>180)return
        if(value===timerSettings[sheet.field])setSheet(null);else usePreset(value,sheet.field)}}>
        <label>时长（分钟）<input type="number" inputMode="numeric" required min={1} max={180} step={1} value={minutes} onChange={e=>changeMinutes(e.target.value)}/></label>
        <button className="primary-button" disabled={room.saving}>确定</button>
      </form></Sheet>}
    {sheet?.type==='picker' && <Sheet title="关联今日任务" onClose={()=>setSheet(null)}>
      <div className="training-pick">{[...tasks,{id:'',title:'不关联任务'}].map(t=>
        <button key={t.id} disabled={room.saving} aria-pressed={(selected?.id||'')===t.id} onClick={async()=>{if(await linkTask(t.id))setSheet(null)}}>
          {t.title}{t.durationMin?' · '+t.durationMin+' 分钟':''}{(selected?.id||'')===t.id && <Check size={14}/>}
        </button>)}</div></Sheet>}
    {sheet?.type === 'settings' && <Sheet title="按你的节奏，认真一会儿" subtitle={unsettled ? '本轮不变，下轮使用新时长（1–180 分钟）。' : '每轮 1–180 分钟，选择舒服的节奏。'} onClose={() => setSheet(null)}><form className="dr-form" onSubmit={saveSettings}><div className="dr-form-row">{Object.values(modes).map((item) => <label key={item.field}>{item.label}（分钟）<input type="number" inputMode="numeric" step={1} min={1} max={180} value={settings[item.field]} onChange={(event) => setSettings({ ...settings, [item.field]: event.target.value })} required/></label>)}</div>
      {[['focusPresets','专注预设'],['breakPresets','休息预设']].map(([key,label])=>
        <div className="dr-form-row" key={key} aria-label={label}>{[0,1,2].map(i=>
          <label key={i}>{label} {i+1}
            <input type="number" inputMode="numeric" min={1} max={180} step={1} required
              value={settings[key]?.[i] ?? ''} onChange={e=>{
                const index=i,value=e.target.value
                setSettings(previous=>{
                  const list=[...(previous[key]||[])];list[index]=value
                  return {...previous,[key]:list}
                })
              }}/>
          </label>)}</div>)}
      <label className="timer-goal-field">正向计时目标（分钟）
        <input type="number" min="0" max="1440" step="1" inputMode="numeric" placeholder="0" value={settings.countUpGoalMin ?? 0}
          onChange={e=>setSettings({...settings,countUpGoalMin:e.target.value})}/>
        <small>0 表示不限时。达到目标时提醒，继续累计到手动结束。</small>
      </label>
      <div className="focus-reminders bell-settings">
        <div className="bell-row">
          <label className="dr-checkbox-label"><input type="checkbox" checked={settings.soundEnabled}
            onChange={e=>setSettings({...settings,soundEnabled:e.target.checked})}/>前台结束铃声</label>
          <button type="button" className="bell-preview" onClick={async()=>{
            const played = await previewBell()
            setSoundHint(played ? '若听不到，请检查标签页静音和设备音量。' : '未能播放，请检查浏览器的声音权限。')
          }}><Volume2 size={14}/>试听铃声</button>
        </div>
        {soundHint && <p role="status">{soundHint}</p>}
        <label className="dr-checkbox-label"><input type="checkbox" disabled={!settings.soundEnabled} checked={!!settings.loopEnabled}
          onChange={e=>setSettings({...settings,loopEnabled:e.target.checked})}/>循环响铃，直到确认</label>
      </div>
      <div className="focus-reminders">
        <label className="dr-checkbox-label">
          <input type="checkbox" checked={Boolean(settings.notificationsEnabled && permission==='granted')}
            disabled={asking || permission==='unsupported' || permission==='denied'}
            onChange={event=>toggleNotifications(event.target.checked)}/>
          <span>专注和休息结束时发送系统通知</span>
        </label>
        <p>{permission==='unsupported' ? '当前浏览器暂不支持系统通知，站内提醒仍会显示。'
          : permission==='denied' ? '浏览器已关闭通知，可在网站权限中开启。站内提醒仍会显示。'
          : '请保持网页打开。浏览器暂停后台运行时，返回页面会补提醒。'}</p>
        {room.uid && permission==='granted' && <PushSetting notificationsEnabled={settings.notificationsEnabled} onPermission={setPermission}/>}
      </div>
      {settingsError && <p className="form-error" role="alert">{settingsError}</p>}
      <button className="primary-button" type="submit" disabled={asking}><Check size={16}/>保存番茄钟设置</button></form></Sheet>}
    {sheet?.type === 'reset' && <Sheet title="给这一轮画个小句号？" subtitle="重置会清空本轮计时，之前累计的专注时长会保留。" onClose={() => setSheet(null)}><button className="primary-button" onClick={async () => { if(await completeTimer(true, sheet.mode)) setSheet(null) }}>记录已专注时间并重置</button><button className="cancel-button" onClick={() => { resetTimer(sheet.mode); setSheet(null); notify('本轮已重置') }}>直接重置这一轮</button><button className="text-button dr-center" onClick={() => setSheet(null)}>继续留在这一刻</button></Sheet>}
  </div>
}
