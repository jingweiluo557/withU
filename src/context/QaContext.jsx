import { LocalAdapter } from '../adapters/LocalAdapter.js'
import { useSpace } from './SpaceContext.jsx'
import { createContext, useContext, useEffect, useState } from 'react'
import { initialQaQuestions } from '../data/qaMock.js'
import { QA_STORAGE_KEY, restoreQuestions, updateMyAnswer } from '../lib/qa.js'

const QaContext = createContext(null)

export function QaProvider({ children }) {
  const room=useSpace()
  if(!room.cloud) return <LocalQaProvider>{children}</LocalQaProvider>
  const saveAnswer=(id,text)=>room.put('qa_answers',String(id),{text})
  return <QaContext.Provider value={{questions:room.questions,saveAnswer}}>{children}</QaContext.Provider>
}
function LocalQaProvider({ children }) {
  const [questions, setQuestions] = useState(() => {
    try { return restoreQuestions(LocalAdapter.getItem(QA_STORAGE_KEY)) }
    catch { return initialQaQuestions }
  })
  const [storageError, setStorageError] = useState('')

  useEffect(() => {
    try {
      LocalAdapter.setItem(QA_STORAGE_KEY, JSON.stringify(questions))
      setStorageError('')
    } catch {
      setStorageError('问答暂时无法保存到本机，当前答案仅保留在此页面，请勿关闭。')
    }
  }, [questions])

  function saveAnswer(id, text) {
    setQuestions((previous) => updateMyAnswer(previous, id, text))
  }

  return <QaContext.Provider value={{ questions, saveAnswer, storageError }}>{children}</QaContext.Provider>
}

export const useQa = () => useContext(QaContext)
