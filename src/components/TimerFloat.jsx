import { useLayoutEffect, useRef, useState } from 'react'
import { Check, Coffee, ChevronRight, X } from 'lucide-react'
import { useDaily } from '../context/DailyContext.jsx'
import { navigate } from '../hooks/useAppRoute.js'
import { useTimerNow } from '../hooks/useTimerNow.js'
import { timerClock, timerSeconds } from '../lib/daily.js'
import { TomatoTimer } from './Illustrations.jsx'
import './timerFloat.css'

const bottomRight = { x:1, y:1 }

// Use the full frame for dragging. Only the bottom corner occupied by the
// quick-add button is unavailable. Keep the stored position independent of it.
function avoidButton(pos, corner) {
  if (!corner || pos.x <= corner.beside || pos.y <= corner.above) return pos
  const left = (pos.x - corner.beside) * corner.width
  const up = (pos.y - corner.above) * corner.height
  return corner.beside >= 0 && (pos.y === 1 || left < up)
    ? { x:corner.beside, y:pos.y }
    : { x:pos.x, y:Math.max(0, corner.above) }
}

export function TimerFloat({ path }) {
  const { data, notice, dismissNotice, previewBell } = useDaily()
  const timer = data.timer
  const [hiddenId, hide] = useState('')
  const [position, setPosition] = useState(null)
  const [corner, setCorner] = useState(null)
  const pillRef = useRef(null)
  const drag = useRef(null)
  const dragged = useRef(false)
  const alert = notice?.deadline && timer?.id === notice.id
  const active = timer?.running || timer?.status === 'paused'
  const folded=active && hiddenId===timer.id && !alert
  const visible=alert || (active && path!=='/daily/focus')
  const now = useTimerNow(visible ? timer : null)
  useLayoutEffect(() => {
    const pill = pillRef.current
    const fab = document.querySelector('.dr-fab')
    if (!pill || !fab) {
      setCorner(null)
      return
    }
    const frame = pill.parentElement
    function measure() {
      const area = frame.getBoundingClientRect()
      const button = fab.getBoundingClientRect()
      const box = pill.getBoundingClientRect()
      const width = Math.max(1, area.width - box.width)
      const height = Math.max(1, area.height - box.height)
      const gap = 10
      setCorner({ width, height,
        beside:(button.left - area.left - box.width - gap) / width,
        above:(button.top - area.top - box.height - gap) / height })
    }
    measure()
    const observer = new ResizeObserver(measure)
    for (const element of [frame, pill, fab]) observer.observe(element)
    return () => observer.disconnect()
  }, [visible, path, folded])
  if (!visible) return null

  function down(e) {
    if (e.button !== 0 || !e.isPrimary) return
    dragged.current = false
    const pill = e.currentTarget.parentElement
    const frame = pill.parentElement.getBoundingClientRect()
    const bounds = pill.getBoundingClientRect()
    drag.current = { x:e.clientX, y:e.clientY, side:anchor.x, startX:bounds.left-frame.left, startY:bounds.top-frame.top,
      width:frame.width-bounds.width, height:frame.height-bounds.height }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e) {
    const d = drag.current
    if (!d || !e.isPrimary) return
    const x = e.clientX - d.x, y = e.clientY - d.y
    if (!d.moved && Math.hypot(x, y) < 5) return
    d.moved = true
    d.horizontal = Math.abs(x) >= 5
    dragged.current = true
    const fraction = (n, max) => Math.min(1, Math.max(0, n/Math.max(1, max)))
    setPosition({ x:fraction(d.startX+x, d.width), y:fraction(d.startY+y, d.height) })
  }
  function snap() {
    const d = drag.current
    if (d?.moved) setPosition(p => ({ x:d.horizontal ? Math.round(p.x) : d.side, y:p.y }))
    drag.current = null
  }
  const dragHandlers = {onPointerDown:down, onPointerMove:move, onPointerUp:snap, onPointerCancel:snap}
  function close() {
    if (alert) dismissNotice()
    hide(timer.id)
  }
  const label = alert ? (timer.countUp?'已达目标':'已完成') : !timer.running?'已暂停':timer.mode==='focus'?'专注中':'休息中'
  const anchor = (!alert && position) || bottomRight
  const pos = avoidButton(anchor,corner)
  return <div className="timer-frame">
    <aside ref={pillRef} className={'timer-pill'+(alert?' reached':'')+(folded?' folded':'')} aria-label="番茄钟浮窗"
      style={{'--x':pos.x, '--y':pos.y}}>
      <button className="timer-open" aria-label="打开番茄钟" {...dragHandlers}
        onKeyDown={e=>{
          if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return
          e.preventDefault()
          setPosition({x:e.key==='ArrowLeft'?0:e.key==='ArrowRight'?1:anchor.x,
            y:Math.max(0,Math.min(1,pos.y+(e.key === 'ArrowDown' ? 0.1 : e.key === 'ArrowUp' ? -0.1 : 0)))})
        }} onClick={e=>{
        if (!dragged.current || e.detail === 0) {hide('');navigate('/daily/focus')}
      }}>
        {timer.mode==='focus'?<svg viewBox="0 0 40 40" width="24" height="24"><TomatoTimer/></svg>:<Coffee size={19}/>}
        {!folded && <span>{(!timer.running || alert) && <small>{label}</small>}<b>{timerClock(timerSeconds(timer,now))}</b></span>}
      </button>
      {!folded && <button aria-label={alert?'关闭番茄钟浮窗':'收起番茄钟浮窗'} onClick={close}>
        {alert?<X size={15}/>:<ChevronRight size={16}/>}
      </button>}
    </aside>
    {alert && <div className="timer-completion" role="alert">
      <div><strong>{timer.countUp?'目标达成':timer.mode==='focus'?'这一轮专注完成啦':'休息结束啦'}</strong>
        <p>{notice.message}</p>
        {notice.audioBlocked && <button className="timer-replay" onClick={previewBell}>铃声未能自动播放，点此重试</button>}
      </div>
      <button onClick={dismissNotice}><Check size={14}/>知道了</button>
    </div>}
  </div>
}
