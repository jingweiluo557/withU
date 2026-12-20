import { fitnessComments } from '../lib/fitness.js'
import { createEmptyDay, defaultPomodoroSettings } from '../data/dailyMock.js'
import { partnerLabel, periodView } from '../lib/profile.js'
import { cloudQuestions } from '../lib/questions.js'
import { dateKey } from '../lib/diary.js'
import { daysBetween, isDate, mealParts } from '../lib/daily.js'
import { validSleep } from '../lib/sleep.js'

const emptyPeriod = () => ({ records: [], lastStart: null, cycleDays: 28, durationDays: 7, notes:{} })
export function project(snapshot, uid) {
  const { rows, space, members } = snapshot
  const mine = members.find(m => m.user_id === uid)
  const other = members.find(m => m.user_id !== uid)
  if (!mine) throw Error('NO_MEMBERSHIP')
  const who = row => row.user_id === uid ? 'me' : 'partner'
  const people = {
    me: { ...mine, label: '我', name: mine.nickname, color: mine.role === 'owner' ? 'cream' : 'ginger' },
    partner: { ...other, label: partnerLabel(mine.gender), name: other?.nickname || '等待加入', color: mine.role === 'owner' ? 'ginger' : 'cream' },
  }
  const entries = rows.mood_diaries.map(r => ({
    ...r.payload, author: who(r), date: r.id,
    unread: !rows.diary_reads.some(a => a.id === r.payload.id && a.payload.seen === r.version && a.user_id !== r.user_id),
    revision: r.version,
    comments: rows.diary_comments.filter(c => c.payload.entryId === r.payload.id)
      .map(c => ({ id:c.id, text:c.payload.text, author:who(c) })),
  }))
  const {questions,archive}=cloudQuestions(rows,uid)
  const settings = id => rows.user_settings.find(r => r.id === id)?.payload
  const daily = { version:1, days:{}, weight:[], period:emptyPeriod(), partnerPeriod:emptyPeriod(),
    pomodoroSettings:settings('focus') || {...defaultPomodoroSettings}, pomodoroBg:settings('background')?.path || 'default',
    timer:rows.study_sessions.find(r => who(r)==='me')?.payload || null, creditedSessions:[],
    partnerTimer:rows.study_sessions.find(r => who(r)==='partner')?.payload || null,
    schedule:settings('schedule'), sleep:{me:{},partner:{}} }
  const day = date => daily.days[date] ||= createEmptyDay()
  for (const r of rows.meal_records) {
    const [date,meal] = r.id.split('/')
    if (isDate(date) && ['breakfast','lunch','dinner'].includes(meal)) day(date).meals[who(r)][meal] = mealParts(r.payload)
  }
  for (const r of rows.study_days) {
    if(r.id==='avatar/status'){
      daily[who(r)==='me'?'avatarStatus':'partnerStatus']=r.payload?.kind
      continue
    }
    if(r.id==='garden/votes'){
      daily[who(r)==='me'?'gardenVotes':'partnerVotes']=r.payload
      continue
    }
    // Separate nightly rows keep sleep edits independent of focus timers and older clients.
    if (r.id.startsWith('sleep/') && isDate(r.id.slice(6)) && validSleep(r.payload)) {
      daily.sleep[who(r)][r.id.slice(6)]=r.payload
      continue
    }
    if (!isDate(r.id)) continue
    const study = day(r.id).study
    const {targetMin,focusedMin,pomodoroCount,work,rest,sessions,order}=r.payload
    if (who(r)==='me') Object.assign(study,{targetMin,focusedMin,pomodoroCount,work,rest,sessions,order})
    else Object.assign(study,{partnerTargetMin:targetMin,partnerFocusedMin:focusedMin,partnerWork:work,partnerRest:rest,partnerSessions:sessions,partnerOrder:order})
  }
  for (const r of rows.study_tasks) {
    const { date, owner, ...task } = r.payload
    if (isDate(date)) day(date).study.tasks.push({ ...task,id:r.id,owner:owner==='shared'?'shared':who(r),creator:r.user_id })
  }
  const weights = new Map()
  for (const r of rows.weight_records) {
    if (!weights.has(r.id)) weights.set(r.id,{date:r.id,me:null,partner:null})
    weights.get(r.id)[who(r)] = r.payload.kg
  }
  daily.weight = [...weights.values()].sort((a,b)=>a.date.localeCompare(b.date))
  for (const r of rows.period_records) {
    const period = who(r)==='me'?daily.period:daily.partnerPeriod
    if (r.id==='preferences') {
      if (r.payload.cycleDays>=7 && r.payload.cycleDays<=90) period.cycleDays=Number(r.payload.cycleDays)
      if (r.payload.durationDays>=1 && r.payload.durationDays<=20) period.durationDays=Number(r.payload.durationDays)
      period.manual=r.payload.manual ?? true
    } else if (r.id.startsWith('note/') && isDate(r.id.slice(5))) {
      const {mood,sleep,feel,wish}=r.payload
      period.notes[r.id.slice(5)]={mood,sleep,feel,wish}
    } else if (isDate(r.payload.start)) {
      period.records.push({ ...r.payload, id:r.id })
      if (!period.lastStart || period.lastStart<r.payload.start) period.lastStart=r.payload.start
    }
  }
  const workouts = table => rows[table].map(r=>({...r.payload,id:r.id,user:who(r)}))
  const fitness = { comments:fitnessComments(rows.notifications,uid), records:workouts('fitness_records'),specialDays:workouts('special_days'),
    active:{me:null,partner:null},settings:settings('fitness') || {weekStartsOn:1,showMetrics:true} }
  for (const r of rows.fitness_active) fitness.active[who(r)] = r.payload
  return {rows,space,people,uid,entries,questions,archive,daily,fitness,
    days:Math.max(1,daysBetween(space.together_since,dateKey(new Date()))+1)}
}

// Flatten only editable fields, keeping the original owner for shared records.
function serialize(section, data, {uid, people}) {
  const result = new Map()
  const put = (table,id,payload,user_id=uid) => result.set([table,user_id,id].join(':'),{table,user_id,id,payload})
  if (section==='daily') {
    // Like garden votes, this is a separate per-member row; only serialize my side.
    if(data.avatarStatus)put('study_days','avatar/status',{kind:data.avatarStatus})
    if(data.gardenVotes)put('study_days','garden/votes',data.gardenVotes)
    for (const [night,row] of Object.entries(data.sleep?.me || {})) {
      if (isDate(night) && validSleep(row)) put('study_days','sleep/'+night,row)
    }
    for (const [date,{ meals,study }] of Object.entries(data.days)) {
      for (const [meal,value] of Object.entries(meals.me)) {
        const {path,text}=mealParts(value)
        if (path || text) put('meal_records',date+'/'+meal,{...(path && {path}),...(text && {text})})
      }
      const {targetMin,focusedMin,pomodoroCount,work,rest,sessions,order}=study
      if (targetMin!==180 || focusedMin || pomodoroCount || work || rest || sessions?.length || order?.length) put('study_days',date,{targetMin,focusedMin,pomodoroCount,work,rest,sessions,order})
      for (const { id,creator,owner,title,durationMin,done,kind,priority,continuous,estimate,deferred,source,workout,completedAt,generated,trainingMin } of study.tasks) {
        if (owner!=='partner') put('study_tasks',id,{date,owner,title,durationMin,done,kind,priority,continuous,estimate,deferred,source,workout,completedAt,generated,trainingMin},creator||uid)
      }
    }
    for (const r of data.weight) if (r.me!=null) put('weight_records',r.date,{kg:r.me})
    const { editable, helping, period } = periodView(data, people.me.gender, people.partner)
    if (editable) {
      const owner = helping ? people.partner.user_id : uid
      for (const {id,start,end,estimated} of period.records) put('period_records',id,{start,end,estimated},owner)
      // A note covers just one day. Its end keeps it outside 004's one-open-period index.
      // No start field, so older clients ignore it when reading cycle dates.
      if(!helping) for(const [date,note] of Object.entries(period.notes || {}))
        put('period_records','note/'+date,{...note,end:date},owner)
      put('period_records','preferences',{cycleDays:period.cycleDays,durationDays:period.durationDays,manual:period.manual},owner)
    }
    if (data.timer) put('study_sessions','current',data.timer)
    put('user_settings','focus',data.pomodoroSettings)
    if(data.schedule) put('user_settings','schedule',data.schedule)
    put('user_settings','background',{path:data.pomodoroBg})
  } else if (section==='fitness') {
    for (const [key,table] of [['records','fitness_records'],['specialDays','special_days']]) {
      for (const {id,user,...record} of data[key]) if (user==='me') put(table,id,record)
    }
    if (data.active.me) put('fitness_active','current',data.active.me)
    put('user_settings','fitness',data.settings)
  }
  return result
}

export function mutation(model,table,id,payload,user_id=model.uid) {
  const row=model.rows[table].find(r=>r.user_id===user_id && r.id===id)
  return {table,id,user_id,version:row?.version,op:payload==null?'delete':'save',payload}
}
export function changesFor(model,section,next) {
  const previous=serialize(section,model[section],model)
  const current=serialize(section,next,model)
  const changes=[]
  for (const key of new Set([...previous.keys(),...current.keys()])) {
    const old=previous.get(key), value=current.get(key)
    if (JSON.stringify(old?.payload)===JSON.stringify(value?.payload)) continue
    const {table,id,user_id}=value||old
    changes.push(mutation(model,table,id,value?.payload,user_id))
  }
  return changes
}
