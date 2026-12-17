import { LocalAdapter } from '../adapters/LocalAdapter.js'
import { useSpace } from './SpaceContext.jsx'
import { createContext, useContext, useEffect, useState } from 'react'
import { QA_STORAGE_KEY, updateMyAnswer } from '../lib/qa.js'
import { DAILY_QA_KEY, beijingDay, keyOf, localQuestions, localArchive } from '../lib/questions.js'

const QaContext=createContext(null)
export const useQa=()=>useContext(QaContext)

export function QaProvider({children}) {
  const room=useSpace()
  if(!room.cloud) return <LocalQaProvider>{children}</LocalQaProvider>
  function saveAnswer(id,text) {
    const target=room.questions.find(q=>q.id===id)
    if(!target || !target.unlocked) return false
    return room.put('qa_answers',keyOf(target.date),{text})
  }
  return <QaContext.Provider value={{questions:room.questions,archive:room.archive,saveAnswer}}>{children}</QaContext.Provider>
}

function LocalQaProvider({children}) {
  const [archive]=useState(()=>{
    try {return localArchive(LocalAdapter.getItem(QA_STORAGE_KEY))} catch {return []}
  })
  const [daily,set]=useState(()=>{
    try {return localQuestions(JSON.parse(LocalAdapter.getItem(DAILY_QA_KEY)),beijingDay())}
    catch {return localQuestions(null,beijingDay())}
  })
  const [storageError,fail]=useState('')
  useEffect(()=>{
    const check=()=>set(old=>old.questions.at(-1).date<beijingDay()?localQuestions(old,beijingDay()):old)
    const timer=setInterval(check,5000)
    document.addEventListener('visibilitychange',check)
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',check)}
  },[])
  useEffect(()=>{
    try {LocalAdapter.setItem(DAILY_QA_KEY,JSON.stringify(daily));fail('')}
    catch {fail('本机存储不可用，请先保留答案。')}
  },[daily])
  const saveAnswer=(id,text)=>set(old=>({...old,questions:updateMyAnswer(old.questions,id,text)}))
  return <QaContext.Provider value={{questions:daily.questions,archive,storageError,saveAnswer}}>{children}</QaContext.Provider>
}
