import { notificationPermission, requestTimerPermission } from '../../lib/timerReminders.js'
import { useSpace, useImage } from '../../context/SpaceContext.jsx'
import { uploadImage, removeImage } from '../../services/media.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Bell, BellOff, Check, ChevronDown, Heart, ImagePlus, Pause, Play, RotateCcw, Settings2, Timer } from 'lucide-react'
import { useDaily } from '../../context/DailyContext.jsx'
import { BG_PRESETS, TIMER_MODES, createTimer, formatMinutes, progressPercent, readImage, remainingSeconds } from '../../lib/daily.js'
import { dateKey } from '../../lib/diary.js'
import { Sheet } from '../Sheet.jsx'
import { DailyHeader } from './DailyShared.jsx'

export function Pomodoro({ onBack, onFeedback, onGoal, notify }) {
  const { data, getDay, toggleTask, startTimer, pauseTimer, resetTimer, completeTimer, linkTask, setPomodoroSettings, setBackground } = useDaily()
  const timer = useMemo(() => data.timer || createTimer(data.pomodoroSettings), [data.timer, data.pomodoroSettings])
  const [now, setNow] = useState(Date.now())
  const [sheet, setSheet] = useState(null)
  const [settings, setSettings] = useState(data.pomodoroSettings)
  const [permission, setPermission] = useState(notificationPermission)
  const [asking, setAsking] = useState(false)
  const [uploading, setUploading] = useState(false)
  const imageInput = useRef(null)
  useEffect(() => {
    setNow(Date.now())
    if (!timer.running) return
    const tick = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(tick)
  }, [timer.running, timer.id])
  const remaining = remainingSeconds(timer, now)
  const elapsed = timer.totalSec - remaining
  const unsettled = timer.status !== 'completed' && elapsed > 0
  const today = dateKey(new Date())
  const study = getDay(today).study
  const tasks = study.tasks.filter(task=>task.owner!=='partner' && !task.deferred && !task.done)
  const linked = timer.mode==='focus' && timer.status==='completed' && getDay(timer.recordDate).study.tasks.find(t=>t.id===timer.taskId && !t.done && !t.deferred && t.owner!=='partner')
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
  const time = `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`

  const inProgress=timer.running || timer.status==='paused'
  function editMinutes() {
    setPermission(notificationPermission())
    setSettings(data.pomodoroSettings)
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
  async function usePreset(focusMin) {
    if(focusMin===data.pomodoroSettings.focusMin) return
    if(await setPomodoroSettings({...data.pomodoroSettings,focusMin})) {
      notify(inProgress?'下轮专注已设为 '+focusMin+' 分钟':'专注时长已设为 '+focusMin+' 分钟')
    }
  }
  function chooseMode(value) {
    if (value === timer.mode) return
    if (unsettled) { setSheet({ type: 'reset', mode: value }); return }
    resetTimer(value)
  }
  function reset(value = timer.mode) {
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

  return <div className={`dr-page dr-focus-page dr-bg-${custom ? 'custom' : data.pomodoroBg}`} style={bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined}>
    <DailyHeader title="番茄专注" onBack={onBack} onFeedback={onFeedback} action={<button className="dr-background-button" onClick={() => setSheet({ type: 'background' })}><ImagePlus size={14}/>换背景</button>}/>
    <div className="dr-focus-body"><div className="dr-focus-tools"><span className="handwritten">a quiet moment to grow</span><div><button className="dr-small-icon" aria-label={data.pomodoroSettings.soundEnabled ? '关闭结束铃声' : '开启结束铃声'} onClick={async () => { const enabled = !data.pomodoroSettings.soundEnabled; if (await setPomodoroSettings({ ...data.pomodoroSettings, soundEnabled: enabled })) notify(enabled ? '结束铃声已开启，开始专注后生效' : '结束铃声已关闭') }}>{data.pomodoroSettings.soundEnabled ? <Bell size={16}/> : <BellOff size={16}/>}</button><button className="dr-small-icon" aria-label="设置番茄钟时长" onClick={editMinutes}><Settings2 size={16}/></button></div></div>
      <div className="dr-timer-modes" role="group" aria-label="番茄钟模式">{Object.entries(TIMER_MODES).map(([id, item]) => <button key={id} className={id === timer.mode ? 'active' : ''} onClick={() => chooseMode(id)} aria-pressed={id === timer.mode}>{item.label}<span>{data.pomodoroSettings[item.field]}分钟</span></button>)}</div>
      <div className={`dr-timer-dial ${timer.running ? 'running' : ''}`}><svg viewBox="0 0 240 240" aria-hidden="true"><circle cx="120" cy="120" r="108" fill="#fffbf7b5" stroke="#ead8d1" strokeWidth="3"/><circle cx="120" cy="120" r="108" fill="none" stroke="#c8949e" strokeWidth="4" strokeLinecap="round" strokeDasharray={2 * Math.PI * 108} strokeDashoffset={2 * Math.PI * 108 * (1 - remaining / timer.totalSec)} transform="rotate(-90 120 120)"/><path d="m116 14 4 4 4-4" stroke="#d4b1a6" fill="none" strokeWidth="1.2"/></svg><div><Timer size={21} strokeWidth={1.25}/><span className="dr-timer-caption">{timer.status === 'completed' ? '这一段，已好好完成' : timer.running ? `${mode.label}中` : timer.status === 'paused' ? '暂停一下，也没关系' : '准备好，慢慢开始'}</span><strong role="timer" aria-label="番茄钟剩余时间">{time}</strong><Heart size={12}/></div></div>
      {timer.mode==='focus' && <div className="focus-length">
        <div><span>{inProgress?'下轮专注':'专注时长'}</span><button onClick={editMinutes} aria-label="自定义专注时长">自定义 · {data.pomodoroSettings.focusMin} 分钟 <ChevronDown size={13}/></button></div>
        <div role="group" aria-label="常用专注时长">{[15,25,45,60].map(n=>
          <button key={n} disabled={room.saving} aria-pressed={n===data.pomodoroSettings.focusMin} onClick={()=>usePreset(n)}>{n} 分钟</button>
        )}</div>
      </div>}
      <div className="dr-link-task"><label htmlFor="dr-focus-task">关联今日任务</label><div><select id="dr-focus-task" value={tasks.some((task) => task.id === timer.taskId) ? timer.taskId : ''} onChange={(event) => linkTask(event.target.value)} disabled={timer.running || unsettled}><option value="">先专心做一件事，不关联任务</option>{tasks.map((task) => <option key={task.id} value={task.id}>{task.title}{task.done ? '（已完成）' : ''}</option>)}</select><ChevronDown size={13}/></div></div>
      <div className="dr-timer-controls"><button className="primary-button" onClick={() => { setNow(Date.now()); timer.running ? pauseTimer() : startTimer() }}>{timer.running ? <Pause size={16}/> : <Play size={16}/>} {timer.running ? '暂停一下' : timer.status === 'paused' ? '继续专注' : timer.status === 'completed' ? '再来一轮' : timer.mode === 'focus' ? '开始专注' : '开始休息'}</button><button className="dr-reset-button" onClick={() => reset()}><RotateCcw size={16}/>重置</button></div>
      <div className="dr-finish-line">{unsettled ? <button onClick={() => completeTimer(true)}>提前结束并记录 {Math.floor(elapsed / 60)} 分钟<Check size={12}/></button> : <span>完成专注后，自动计入专注时长。</span>}</div>
      {linked && <button className="dr-dashed-add" onClick={()=>toggleTask(timer.recordDate,linked.id)}><Check size={15}/>确认完成 · {linked.title}</button>}
      <section className="dr-focus-summary"><div><span>今天已经认真了 <b>{formatMinutes(study.focusedMin)}</b></span><button onClick={() => onGoal(today)}>目标 {formatMinutes(study.targetMin)}<Settings2 size={11}/></button></div><div className="dr-progress-track"><span style={{ width: `${percent}%` }}/></div><footer><span><Timer size={12}/>× {study.pomodoroCount}<small>完成番茄</small></span><span>{room.people.partner.label}也专注了 {formatMinutes(study.partnerFocusedMin)}<Heart size={11}/></span></footer></section>
    </div>
    {sheet?.type === 'background' && <Sheet title="选一片喜欢的风景" subtitle="背景会加上柔光，让每一秒都清楚可见。" onClose={() => setSheet(null)}><input ref={imageInput} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={upload} aria-label="上传番茄钟背景"/><button className="dr-upload-background" onClick={() => imageInput.current?.click()} disabled={uploading}><ImagePlus size={19}/>{uploading ? '正在收藏风景…' : '上传本地图片'}<span>{room.cloud?'自动压缩':'小于 1.5MB'}</span></button><div className="dr-background-options">{BG_PRESETS.map((background) => <button key={background.id} onClick={async () => { if (await changeBackground(background.id)) { setSheet(null); notify('专注的小风景已更换') } }} className={data.pomodoroBg === background.id ? 'active' : ''}><span className={`dr-background-swatch dr-bg-${background.id}`}>{background.id === data.pomodoroBg && <Check size={18}/>}</span>{background.label}</button>)}</div><button className="cancel-button" onClick={async () => { if (await changeBackground('default')) { setSheet(null); notify('已恢复粉白默认背景') } }}><RotateCcw size={13}/>恢复默认</button></Sheet>}
    {sheet?.type === 'settings' && <Sheet title="按你的节奏，认真一会儿" subtitle={inProgress ? '本轮不变，下轮使用新时长（1–180 分钟）。' : '每轮 1–180 分钟，选择舒服的节奏。'} onClose={() => setSheet(null)}><form className="dr-form" onSubmit={async (event) => { event.preventDefault(); const next = { ...settings }; for (const item of Object.values(TIMER_MODES)) next[item.field] = Number(next[item.field]); if (Object.values(TIMER_MODES).every((item) => Number.isInteger(next[item.field]) && next[item.field] >= 1 && next[item.field] <= 180) && await setPomodoroSettings(next)) { setSheet(null); notify('番茄钟设置已更新') } }}><div className="dr-form-row dr-three-fields">{Object.values(TIMER_MODES).map((item) => <label key={item.field}>{item.label}（分钟）<input type="number" inputMode="numeric" step={1} min={1} max={180} value={settings[item.field]} onChange={(event) => setSettings({ ...settings, [item.field]: event.target.value })} required/></label>)}</div><label className="dr-checkbox-label"><input type="checkbox" checked={settings.autoComplete} onChange={(event) => setSettings({ ...settings, autoComplete: event.target.checked })}/><span>完整一轮达到预计用时后，自动完成个人任务</span></label>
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
      </div>
      <button className="primary-button" type="submit" disabled={asking}><Check size={16}/>保存番茄钟设置</button></form></Sheet>}
    {sheet?.type === 'reset' && <Sheet title="给这一轮画个小句号？" subtitle="重置会清空本轮计时，之前累计的专注时长会保留。" onClose={() => setSheet(null)}><button className="primary-button" onClick={async () => { if(await completeTimer(true, sheet.mode)) setSheet(null) }}>记录已专注时间并重置</button><button className="cancel-button" onClick={() => { resetTimer(sheet.mode); setSheet(null); notify('本轮已重置') }}>直接重置这一轮</button><button className="text-button dr-center" onClick={() => setSheet(null)}>继续留在这一刻</button></Sheet>}
  </div>
}
