import prompts from '../data/dailyQuestions.json' with {type:'json'}
import {initialQaQuestions} from '../data/qaMock.js'
import {daysBetween, shiftDate, isDate} from './daily.js'
import {isValidQuestion} from './qa.js'

export const DAILY_QA_KEY='with-u.qa.daily.v2'
export const beijingDay=(now=Date.now())=>new Date(now+8*3600000).toISOString().slice(0,10)
export const keyOf=date=>date.replaceAll('-','')
export function cloudQuestions(rows,uid) {
  const byKey=new Map()
  for(const row of rows.qa_answers) {
    const answers=byKey.get(row.id) || {me:null,partner:null}
    answers[row.user_id===uid?'me':'partner']={text:row.payload.text,updatedAt:row.updated_at}
    byKey.set(row.id,answers)
  }
  const questions=(rows.daily_questions||[]).map(({day_no:id,published_on:date,prompt:question})=>({
    id,question,date,unlocked:true,answers:byKey.get(keyOf(date)) || {me:null,partner:null}
  }))
  const archive=initialQaQuestions.filter(q=>byKey.has(String(q.id))).map(q=>({
    ...q,legacy:true,answers:byKey.get(String(q.id))
  }))
  return {questions,archive}
}

export function localArchive(serialized) {
  if(!serialized) return []
  try {
    const saved=JSON.parse(serialized)
    if(!Array.isArray(saved)) return []
    return saved.filter(q=>isValidQuestion(q) && q.unlocked && (q.answers.me || q.answers.partner)
      && JSON.stringify(q.answers)!==JSON.stringify(initialQaQuestions[q.id-1]?.answers))
      .map(q=>({...q,legacy:true}))
  } catch {return []}
}

export function localQuestions(previous,today) {
  const start=isDate(previous?.start) && previous.start<=today ? previous.start : today
  const old=Array.isArray(previous?.questions)?previous.questions:[]
  const questions=Array.from({length:daysBetween(start,today)+1},(_,i)=>{
    const date=shiftDate(start,i)
    const stored=old[i]
    if(stored?.date===date && stored.id===i+1 && isValidQuestion(stored))return stored
    return {id:i+1,date,question:prompts[i%prompts.length],unlocked:true,answers:{me:null,partner:null}}
  })
  return {start,questions}
}
