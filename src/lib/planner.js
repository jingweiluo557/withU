export const usualHours = { end:'22:30', blocks:[] }
export const duration = n => n < 60 ? n+' 分钟' : Math.floor(n/60)+' 小时'+(n%60 ? ' '+n%60+' 分钟' : '')
export const minute = t => Number(t.slice(0,2))*60 + Number(t.slice(3,5))
export const clock = n => String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')

export function taskInUse(task,data,fitness) {
  const linked = timer => timer?.taskId===task.id && ['running','paused'].includes(timer.status)
  return (task.owner!=='partner' && (linked(data.timer) || fitness.active.me?.taskId===task.id)) ||
    (task.owner!=='me' && (linked(data.partnerTimer) || fitness.active.partner?.taskId===task.id))
}

export function taskProgress(task,study,owner='me') {
  const work = owner==='me'?study.work:study.partnerWork
  const spent = (work?.[task.id] || 0) + (task.kind==='fitness' ? task.trainingMin || 0 : 0)
  const estimate = task.estimate
  const left = Math.max(0, estimate ? estimate.minutes - Math.max(0,spent-estimate.at) : task.durationMin-spent)
  return {...task, spent, left:task.done || task.deferred ? 0 : left}
}

export function planFor(study,owner) {
  const tasks=study.tasks.filter(t=>t.owner===owner || t.owner==='shared').map(t=>taskProgress(t,study,owner))
  const total=tasks.reduce((n,t)=>n+t.durationMin,0)
  const done=tasks.filter(t=>t.done)
  const completed=done.reduce((n,t)=>n+t.durationMin,0)
  const rest=owner==='me'?study.rest:study.partnerRest
  return {tasks,total,done,rest:!total && rest,percent:total ? Math.min(done.length===tasks.length?100:99,Math.round(100*completed/total)):0}
}

// Subtract only the portion of each busy interval that still lies ahead.
// Advancing the cursor also merges overlapping and adjacent appointments.
export function gapsFor(now,{end,blocks}) {
  const stop=minute(end), gaps=[]
  let cursor=now
  for (const [a,b] of blocks.map(pair=>pair.map(minute)).sort((a,b)=>a[0]-b[0])) {
    if(b<=cursor || a>=stop || b<=a) continue
    if(a>cursor) gaps.push([cursor,a])
    cursor=Math.max(cursor,b)
  }
  if(cursor<stop) gaps.push([cursor,stop])
  return gaps
}

// Fit continuous tasks first. Bound the search for unusually long lists and avoid
// claiming impossibility if the limit was reached. Flexible tasks fill the gaps.
function fit(tasks,gaps) {
  const jobs=tasks.filter(t=>t.continuous).sort((a,b)=>b.left-a.left)
  const slots=gaps.map(([a,b])=>b-a)
  let budget=2000
  function place(i) {
    if(i===jobs.length) return true
    if(--budget<0 || i>=100) return null
    const seen=new Set()
    for(const [j,space] of slots.entries()){
      if(seen.has(space) || space<jobs[i].left) continue
      seen.add(space)
      slots[j]-=jobs[i].left
      const possible=place(i+1)
      if(possible!==false) return possible
      slots[j]=space
    }
    return false
  }
  return place(0)
}

export function timeAdvice(study,now,prefs=usualHours) {
  const {tasks,done,rest}=planFor(study,'me')
  const open=tasks.filter(t=>!t.done && !t.deferred).sort((a,b)=>Number(!!b.priority)-Number(!!a.priority))
  const gaps=gapsFor(now,prefs)
  const longest=Math.max(0,...gaps.map(([a,b])=>b-a))
  const available=gaps.reduce((s,[a,b])=>s+b-a,0)
  const needed=open.reduce((s,t)=>s+t.left,0)
  const diff=available-needed
  const report=(title,advice,tone='',calc='')=>({title,advice,tone,calc,needed,available,longest})
  if(!tasks.length) return report(rest?'今天休息':'今天还没安排任务',rest?'好好享受今天吧。':'先写一件想完成的小事。','free')
  if(!open.length) return report(done.length===tasks.length?'今天的计划都完成啦':'今天先到这里吧',
    '完成了 '+done.length+' 项'+(tasks.length>done.length?'，顺延了 '+(tasks.length-done.length)+' 项':'')+'，今天共专注 '+duration(study.focusedMin)+'。','free')
  const overtime=open.find(t=>!t.left)
  if(overtime) return report('这项比预计花的时间多一点',overtime.title+' 已投入 '+duration(overtime.spent)+'。如果已经做完就勾选，否则请更新剩余时间。')
  const calc=prefs.end+' 前还可用 '+duration(available)+'，计划还需 '+duration(needed)+'。'
  if(!available) return report(minute(prefs.end)<=now?'已到计划结束时间':'今天没有空档了','剩余 '+open.length+' 项，可以选想明天继续的任务。','busy',calc)
  const blocked=open.find(t=>t.continuous && t.left>longest)
  if(blocked) return report(diff<0?'预计还差 '+duration(-diff):'时间够，但空档有点短',
    blocked.title+' 需要连续 '+duration(blocked.left)+'，最长空档只有 '+duration(longest)+'。可以换个时段或顺延。','busy',calc)
  if(diff<0){
    const move=open.find(t=>!t.priority && t.owner==='me' && t.left>=-diff && fit(open.filter(o=>o!==t),gaps))
    return report('预计还差 '+duration(-diff),move?'可以把「'+move.title+'」顺延到明天，其他任务就能排下。':'优先做「'+open[0].title+'」，其余的可以改天继续。','busy',calc)
  }
  const fits=fit(open,gaps)
  if(!fits) return report(fits===false?'连续任务排不开':'有几项需要整段时间','最长空档 '+duration(longest)+'。可以换个训练时段或减少一项。','',calc)
  const first=open[0], continuous=open.find(t=>t.continuous)
  const advice=continuous && gaps.length>1 ? '给「'+continuous.title+'」留出连续 '+duration(continuous.left)+'，其余事项可以分时安排。' :
    (first.spent?first.title+' 已投入 '+duration(first.spent)+'，接着做完这一项吧。':'先从「'+first.title+'」开始，预计需要 '+duration(first.left)+'。')
  return report(diff===0?'时间刚好排满':(diff<20?'排得有点紧，余 ':'时间宽裕，余 ')+duration(diff),advice,diff>=20?'free':'',calc)
}

export function recentEffort(days,date,title,training){
  const name=title.trim().replace(/\s+/g,' ').toLowerCase()
  if(!name)return null
  const samples=[]
  for(const key of Object.keys(days).filter(k=>k<date).sort().reverse()){
    const study=days[key].study
    for(const t of study?.tasks||[]){
      if(!t.done||t.deferred||t.owner!=='me'||(t.kind==='fitness')!==training||
        t.title.trim().replace(/\s+/g,' ').toLowerCase()!==name)continue
      const n=taskProgress(t,study).spent
      if(n>0)samples.push(n)
      if(samples.length===3)break
    }
    if(samples.length===3)break
  }
  return samples.length>=2?{count:samples.length,minutes:Math.round(samples.reduce((s,n)=>s+n,0)/samples.length)}:null
}
