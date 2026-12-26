import {dateKey,parseDate} from './diary.js'
import {clock} from './planner.js'
import {mealParts,MEALS} from './daily.js'
export function openBook(page='today',date){
  window.dispatchEvent(new CustomEvent('with-u:book',{detail:{page,date}}))
}
export const dayText=day=>new Date(day*86400000).toISOString().slice(0,10)
export const flowerDays=book=>[...book.letters.filter(l=>l.category==='花期'),book.current].sort((a,b)=>a.first-b.first||Number(a.id)-Number(b.id))
export function commonSlot(rows,day,now){
  const slots=rows.filter(r=>r.date===day)
  const a=slots.find(r=>r.by==='me'),b=slots.find(r=>r.by==='partner')
  if(!a||!b)return null
  const start=Math.max(a.from,b.from,now),end=Math.min(a.to,b.to)
  return start>=end?'':clock(start)+' – '+clock(end)+' · '+(end-start)+' 分钟'
}
export function foodIdeas(days){
  const items=new Map()
  for(const date of Object.keys(days).sort().reverse()){
    const m=days[date].meals
    for(const side of ['me','partner'])for(const {id} of MEALS){
      const text=mealParts(m?.[side]?.[id]).text.trim()
      if(text&&!items.has(text))items.set(text,{text,date})
    }
  }
  return [...items.values()]
}
export function nextDate(r,today){
  if(!r.annual||r.date>=today)return r.date
  let year=+today.slice(0,4)
  for(let i=0;i<9;i++,year++){
    const key=year+r.date.slice(4)
    if(key>=today&&dateKey(parseDate(key))===key)return key
  }
  return r.date
}
export function photoDate(s){
  if(typeof s!=='string')return ''
  return s.includes('/')?s.split('/').map(v=>v.padStart(2,'0')).join('-'):s
}
export function occasion(rows,day){
  return rows.find(r=>nextDate(r,day)===day)?.text||
    ({'01-01':'新年快乐','02-14':'情人节快乐','05-20':'今天也想说爱你','12-25':'圣诞快乐'})[day.slice(5)]
}
