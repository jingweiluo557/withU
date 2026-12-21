import {changeDay, finishTimer, getDay, pausedTimer, timerDue} from './daily.js'
import {withFocus} from './focus.js'
import {trainingTitle} from './fitness.js'

// Evaluate the two sections before committing either. Cloud uses one versioned RPC.
export function linkTraining(data,before,after,now=Date.now()){
  let next=data
  if(!before.active.me && after.active.me && data.timer?.running && data.timer.mode==='focus'){
    const at=after.active.me.startTime??now
    next=!data.timer.countUp && timerDue(data.timer,at)
      ?finishTimer(data,at)
      :{...next,timer:pausedTimer(data.timer,at)}
  }
  for(const old of before.records){
    const current=after.records.find(r=>r.id===old.id && r.user===old.user)
    if(current && current.date===old.date)continue
    next=withFocus(next,old.user,'workout/'+old.id,[],old.date)
    next=changeDay(next,old.date,day=>{
      const tasks=day.study.tasks.flatMap(t=>{
        if(t.workout!==old.id || t.owner!==old.user)return [t]
        if(t.generated)return []
        return [{...t,done:false,completedAt:undefined,workout:undefined,trainingMin:undefined}]
      })
      return {...day,study:{...day.study,tasks}}
    })
  }
  for(const r of after.records){
    const old=before.records.find(v=>v.user===r.user && v.id===r.id)
    if(old===r)continue
    const exact=r.startTime!=null && r.endTime!=null
    const key='workout/'+r.id
    next=withFocus(next,r.user,key,exact?[[r.startTime,r.endTime]]:[],r.date,exact?0:r.durationMin)
    const {study}=getDay(next,r.date)
    const linked=study.tasks.find(t=>t.kind==='fitness' && t.owner===r.user && t.workout===r.id)
    // Updating a record may change focus totals, but must never resurrect
    // a deleted task or write training minutes into a regular to-do.
    if(old?.date===r.date && !linked)continue
    const match=linked ||
      study.tasks.find(t=>t.id===r.taskId && t.kind==='fitness' && t.owner===r.user && !t.deferred && !t.workout)
    const base=match||{id:crypto.randomUUID(),owner:r.user,generated:true,kind:'fitness'}
    const task={...base,workout:r.id,trainingMin:r.durationMin}
    // Keep manual task edits when a linked workout is updated.
    if(base.generated) {
      if(!linked || !old || base.title===trainingTitle(old).slice(0,100)) task.title=trainingTitle(r).slice(0,100)
      if(!linked || !old || base.durationMin===old.durationMin) task.durationMin=r.durationMin
    }
    // A note edit must not re-check a task that was deliberately reopened.
    if(!match?.workout)Object.assign(task,{done:true,completedAt:now})
    const tasks=match?study.tasks.map(t=>t===match?task:t):[...study.tasks,task]
    next=changeDay(next,r.date,d=>({...d,study:{...study,tasks,[r.user==='me'?'rest':'partnerRest']:false}}))
  }
  return next
}
