import { dateKey } from './diary.js'
import { elapsedSeconds as focusElapsed, remainingSeconds, timerClock } from './daily.js'
import { elapsedSeconds, trainingTitle } from './fitness.js'
import { sleepState } from './sleep.js'

// Keep the other person's timer read-only. Only the owner's DailyProvider settles it.
export function timerView(data,owner,now=Date.now()) {
  const t=owner==='me'?data.timer:data.partnerTimer
  if(!t || !['focus','short','long'].includes(t.mode) ||
     !Number.isFinite(t.totalSec) || (!t.countUp && t.totalSec<=0)) return null
  const paused=t.status==='paused' && !t.running
  if(!paused && (t.status!=='running' || !t.running || !Number.isFinite(t.countUp?t.startedAt:t.endsAt))) return null
  const remaining=Math.min(t.totalSec,remainingSeconds(t,now))
  if(!Number.isFinite(remaining) || (!t.countUp && remaining<=0)) return null
  const focus=t.mode==='focus'
  const task=focus && t.taskId && data.days[t.recordDate]?.study.tasks.find(item=>
    item.id===t.taskId && (item.owner===owner || item.owner==='shared') && !item.deferred && !item.done)
  const elapsed=focusElapsed(t,now)
  return {
    kind:focus?'focus':'break',paused,remaining,elapsed,
    date:t.recordDate,taskId:task?.id,title:task?.title || '',
    startedAt:paused?null:t.startedAt ?? t.endsAt-t.remainingSec*1000,
    label:paused?(focus?'已暂停':'休息暂停'):focus?'专注中':'休息一下',
    time:t.countUp?'已用 '+timerClock(elapsed):'剩余 '+timerClock(remaining),
  }
}

function avatarActivity(timer,training,now) {
  if(timer?.kind==='focus' && !timer.paused) return timer
  if(training?.isTraining && Number.isFinite(training.startTime) && training.startTime<=now) {
    const elapsed=elapsedSeconds(training,now),minutes=Math.floor(elapsed/60)
    return {kind:'training',label:'训练中',title:trainingTitle(training),elapsed,
      taskId:training.taskId,date:dateKey(new Date(training.startTime)),
      time:minutes?'已练 '+minutes+' 分钟':'刚开始'}
  }
  return timer
}

export function presenceFor(data,fitness,owner,now) {
  const timer=timerView(data,owner,+now)
  const training=fitness.active[owner]
  const nights=data.sleep?.[owner]
  const state=sleepState(nights,now)
  const bed=state.asleep?nights[state.night].bed:0
  // A new activity can follow a missed morning punch. Never invent a wake time.
  const activity=avatarActivity(!bed || (timer?.kind==='focus' && timer.startedAt>bed)?timer:null,
    training?.startTime>bed?training:null,+now)
  if(bed && activity) return {timer,activity,state:{...state,asleep:false,label:'未记起床',stamp:'未记起床',plan:''}}
  return {timer,activity,state}
}

// Preview whole minutes for advice only, leaving manual estimates and saved totals untouched.
export function studyPreview(study,timer,date) {
  if(!timer?.taskId || timer.date!==date || timer.kind!=='focus') return study
  const minutes=Math.floor(timer.elapsed/60)
  if(!minutes) return study
  const id=timer.taskId
  return {...study,work:{...study.work,[id]:(study.work?.[id]||0)+minutes}}
}

// Live minutes are only a visual preview. Never write them to study.work.
export function previewMinutes(task,timer,date) {
  return ['focus','training'].includes(timer?.kind) && timer.date===date && timer.taskId===task.id &&
    !task.done && !task.deferred ? timer.elapsed/60 : 0
}
