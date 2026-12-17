import { shiftDate, daysBetween, isDate } from './daily.js'
import { dateKey } from './diary.js'

export const phases = ['月经期','经后卵泡期','排卵附近','黄体期']
export const moods = ['开心','平静','疲惫','低落','烦躁','焦虑']
export const sleep = ['睡得好','一般','没睡好']
export const periodEnd = (record,period) => record.end || shiftDate(record.start,period.durationDays-1)
const chronological = (a,b) => a.start.localeCompare(b.start)

// Only use intervals known on the selected date. Never infer missing periods
// by repeatedly adding a cycle after the first missed prediction.
function forecast(period, history) {
  const recent=history.slice(-7)
  const lengths=recent.slice(1).map((r,i)=>daysBetween(recent[i].start,r.start)).sort((a,b)=>a-b)
  const irregular=lengths.some(n=>n<21||n>35) || lengths.at(-1)-lengths[0]>7
  const mid=Math.floor(lengths.length/2)
  const automatic=!period.manual && lengths.length>=3 && !irregular
  const length=automatic ? Math.round((lengths[mid]+lengths[lengths.length-1-mid])/2) : period.cycleDays
  return {length,automatic,irregular:irregular || length<21 || length>35,count:lengths.length}
}

export function phaseAt(status,number) {
  if(!status.latest || number>status.length) return -1
  if(number<=status.bleeding) return 0
  if(status.irregular) return -1
  const remaining=status.length-number+1
  return remaining>16 ? 1 : remaining>=10 ? 2 : 3
}

export function periodSummary(period,date) {
  const history=period.records.filter(r=>r.start<=date).sort(chronological)
  const latest=history.at(-1)
  const base=forecast(period,history)
  if(!latest) return {...base,active:false,day:0,nextStart:null,until:null,phase:-1}
  const day=daysBetween(latest.start,date)+1
  const end=periodEnd(latest,period)
  const active=date<=end
  const nextStart=shiftDate(latest.start,base.length)
  const until=daysBetween(date,nextStart)
  const status={...base,latest,day,active,end,nextStart,until,bleeding:daysBetween(latest.start,end)+1,
    estimated:active && (!latest.end || !!latest.estimated) && day>1}
  return {...status,phase:active?0:phaseAt(status,day)}
}

export function periodDayType(period,date,today=dateKey(new Date())) {
  const s=periodSummary(period,date)
  if(s.active) return s.estimated?'predicted':'recorded'
  if(!s.latest || date<today || period.records.some(r=>r.start>date)) return ''
  return s.until<=0 && s.until> -period.durationDays?'predicted':''
}

// Migration 004 allows only one open record. Close an unconfirmed previous
// interval in the same commit as the new start, retaining its estimated flag.
export function changePeriod(period,change,today=dateKey(new Date())) {
  const records=period.records.slice().sort(chronological)
  const index=records.findIndex(r=>r.id===change.id)
  if(change.action!=='start' && index<0) return {error:'记录已变化，请重新选择。'}
  if(change.action==='remove') records.splice(index,1)
  else {
    const {start,end}=change
    if(!isDate(start)||start>today || end && (!isDate(end)||end>today||end<start))
      return {error:'请核对起止日期，不能填写未来日期。'}
    if(change.action==='start'){
      const last=records.at(-1)
      if(last && start<=periodEnd(last,period))
        return {error:'请先在下方调整上次的结束日期，避免经期重叠。'}
      if(last && !last.end) records[records.length-1]={...last,end:periodEnd(last,period),estimated:true}
      records.push({id:change.id,start,end:null})
    } else {
      const prev=records[index-1], next=records[index+1]
      if(!end && next) return {error:'请补上这次的结束日期。'}
      if(prev && start<=periodEnd(prev,period) || next && end>=next.start)
        return {error:'这段时间与相邻经期重叠，请核对日期。'}
      records[index]={id:change.id,start,end:end || null}
    }
  }
  return {period:{...period,records,lastStart:records.at(-1)?.start || null}}
}

export function careFor(s,note={},partner=false) {
  let why,me,other
  if(!s.latest){
    why='先记下来潮的第一天，就能看到周期变化。'
    me='有感受时随手记一笔，之后能在日历里回看。'
    other='先了解她平时需要什么，出门前可以帮忙备好常用的经期用品。'
  } else if(s.active && s.day<=3){
    why='经期开始时，子宫收缩可能让小腹发紧，腰背也可能有些酸。'
    me='小腹不舒服时可以隔着毛巾温敷。想动一动的话，散步就好。'
    other='可以先接手洗碗或跑腿。她想热敷时，备好用毛巾包住的温水袋。'
  } else if(s.active){
    why=s.estimated?'这几天仍按预计经期显示，实际结束日可以随时补记。':'经量和精力每天都可能变化，按自己的感受安排活动。'
    me='留意经量和身体感受，结束后记下最后一天。'
    other='出门前一起确认路程和休息地点，给她留出随时回家的余地。'
  } else if(s.until<=0){
    why='还没记到新一次开始。漏记、压力和周期波动都有可能，单凭日期无法确定原因。'
    me='先核对日期。有怀孕可能时可考虑验孕，连续三次没来或周期明显改变请就医。'
    other='先确认有没有漏记，减少反复追问。如果她担心，陪她一起咨询医生。'
  } else if(s.phase===1){
    why='经期过去了，卵泡可能还在发育。接近排卵时，白带有时会逐渐变清、变湿润。'
    me='按精力恢复活动，留意分泌物和平时相比有没有变化。'
    other='可以一起选个轻松的散步路线，体力和节奏让她来定。'
  } else if(s.phase===2){
    why='按日期推算，可能接近排卵。白带有时更清透、湿滑，不能据此确定排卵日。'
    me='正常活动即可。白带气味、颜色或质地异常，或伴瘙痒、盆腔痛时请就医。'
    other='照常安排相处时间，留意她实际说的感受，别根据日期猜测情绪或意愿。'
  } else if(s.phase===3){
    why='临近下次经期，有人会腹胀、乳房胀痛或睡不踏实，心情也可能有起伏。'
    me='可以早点休息，记下睡眠和心情。连续看几个周期，更容易发现自己的规律。'
    other='晚上的安排留松一点，分担家务。她想倾诉时先听完，再商量怎么帮忙。'
  } else {
    why='周期长度或近期记录有波动，暂时不推算排卵和黄体期。'
    me='可以继续记下起止日期和感受。周期持续不规律时，带上记录咨询医生。'
    other='先按她今天的精力安排活动。她如果担心周期变化，可以帮忙整理近期记录。'
  }
  const tips=[]
  if(partner && note.wish) tips.push('先看看她写下的陪伴心愿，按她希望的方式来。')
  if(note.sleep==='没睡好') tips.push(partner?'昨晚她没睡好，可以帮忙处理睡前的琐事，让她早些休息。':'昨晚没睡好，今天给自己留一段安静的休息时间。')
  if(['低落','烦躁','焦虑','疲惫'].includes(note.mood)) tips.push(partner?'她记下了'+note.mood+'，先听她说说，想独处时也给她一点空间。':'感觉'+note.mood+'时，先把不急的事放一放，做些能让自己放松的事。')
  if(note.mood==='开心') tips.push(partner?'她心情不错，一起留个今天的小纪念吧。':'可以写下今天让你开心的那件小事。')
  return {why,advice:tips.length?tips.join(''):(partner?other:me)}
}
