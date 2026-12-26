import { dateKey } from './diary.js'
import { isDate, shiftDate } from './daily.js'

// A night is keyed by its evening date. A 01:00 bedtime belongs to yesterday.
// Store actual instants, so a change of UTC offset doesn't distort the duration.
export const nightOf = now => shiftDate(dateKey(now), now.getHours() < 12 ? -1 : 0)
export const clockText = value => value == null ? '' : new Date(value).toTimeString().slice(0,5)
export const segmentsOf=row=>row?.segments || (row?[{bed:row.bed,wake:row.wake}]:[])
export function intervalMinutes(row){
  if(!row || !validSleep(row))return null
  const parts=segmentsOf(row)
  if(parts.some(p=>p.bed==null || p.wake==null))return null
  return Math.round(parts.reduce((s,p)=>s+p.wake-p.bed,0)/60000)
}

export function sleepRow(segments){
  if(segments.length===1)return segments[0]
  return {bed:segments.at(-1)?.bed,wake:segments.at(-1)?.wake,segments}
}

export function punchSleep(before,action,stamp){
  const parts=segmentsOf(before)
  if(action==='bed'){
    if(before && before.wake==null)return null
    return sleepRow([...parts,{bed:stamp,wake:null}])
  }
  if(!before)return {bed:null,wake:stamp}
  if(before.wake!=null)return null
  return sleepRow([...parts.slice(0,-1),{bed:before.bed,wake:stamp}])
}

export function canSaveSleep(nights,night,row,initial,now=Date.now()){
  const values=v=>segmentsOf(v).map(p=>[p.bed,p.wake])
  if(!isDate(night) || JSON.stringify(values(nights[night]))!==JSON.stringify(values(initial)))return false
  if(!row)return true
  if(!validSleep(row) || (row.wake??row.bed)>now)return false
  const other=Object.entries(nights).filter(([key])=>key!==night).flatMap(([,v])=>segmentsOf(v))
  return !segmentsOf(row).some(p=>other.some(q=>p.bed!=null && q.bed!=null &&
    p.bed<(q.wake??q.bed+1) && q.bed<(p.wake??p.bed+1)))
}
export const sleepLength = n => n == null ? '—' : n===0 ? '0分钟' :
  (n>=60 ? Math.floor(n/60)+'小时' : '') + (n%60 ? n%60+'分钟' : '')

export function validSleep(row){
  if(!row?.segments)return validPart(row)
  const a=row.segments
  return Array.isArray(a) && a.length>0 && a.every((p,i)=>validPart(p) && p.bed!=null &&
    (i===a.length-1 || p.wake!=null) && (!i || p.bed>=a[i-1].wake)) &&
    row.bed===a.at(-1).bed && row.wake===a.at(-1).wake
}
function validPart(row) {
  const stamp = n => Number.isSafeInteger(n) && n > 0 && n < 8640000000000000
  return !!row && (row.bed != null || row.wake != null)
    && [row.bed,row.wake].every(n => n == null || stamp(n))
    && (row.bed == null || row.wake == null || row.wake-row.bed >= 60000 && row.wake-row.bed <= 86400000)
}

export function sleepEntry(night,bed,wake,now=new Date()) {
  if (!isDate(night) || (!bed && !wake)) return {error:'请至少填写一个时间。'}
  const tomorrow=shiftDate(night,1)
  const instant=(day,t)=>t ? new Date(day+'T'+t+':00').getTime() : null
  const row={bed:instant(bed<'12:00'?tomorrow:night,bed),wake:instant(bed && bed>='12:00' && wake>bed ? night : tomorrow,wake)}
  if ([bed,wake].some(t=>t && !/^([01]\d|2[0-3]):[0-5]\d$/.test(t))
    || (bed && clockText(row.bed)!==bed) || (wake && clockText(row.wake)!==wake))
    return {error:'请核对日期和时间。'}
  if (row.bed>now || row.wake>now) return {error:'还没到这个时间。'}
  if (row.bed!=null && row.wake!=null && row.wake<=row.bed) return {error:'起床时间要晚于休息时间。'}
  if (!validSleep(row)) return {error:'两次打卡需要相隔 1 分钟到 24 小时。'}
  return {row}
}

export function sleepState(nights={},now=new Date()) {
  const today=dateKey(now), yesterday=shiftDate(today,-1)
  const evening=now.getHours()>=18
  const current=nights[today]
  const night=current?.bed!=null && current.bed<=now ? today : yesterday
  const row=nights[night]
  const recorded=validSleep(row) && (row.wake??row.bed)<=now
  const awake=recorded && row.wake!=null
  const stale=recorded && !awake && (now-row.bed>=14*3600000 || night===yesterday && evening)
  const asleep=recorded && !awake && !stale
  // Don't immediately offer the opposite action after a post-midnight bedtime.
  const readyToWake=now-row?.bed>=15*60000
  const again=!!(awake && row.bed!=null && night===yesterday && now.getHours()<6 && now-row.wake>=60000)
  const action=asleep ? (readyToWake?'wake':null)
    : (evening || again) ? 'bed' : awake || (stale && now-row.bed>=86400000) ? null
    : (!recorded && now.getHours()<4 ? 'bed':'wake')
  return {night:recorded?night:evening?today:yesterday,asleep,awake,stale,action,again,
    actionNight:action==='bed'?nightOf(now):recorded?night:yesterday,
    label:asleep?'休息中':awake?'已起床':stale?'未记起床':'未记录',
    stamp:recorded?clockText(row.wake??row.bed)+(awake?' 起床':' 休息'):'',
    plan:asleep?(night===today?'已休息':'还没起床'):stale?'未记起床':''}
}
