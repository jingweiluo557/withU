import { LocalAdapter } from '../adapters/LocalAdapter.js'
import { useSpace } from './SpaceContext.jsx'
import { createContext, useContext, useEffect, useState } from 'react'
import { STORAGE_KEY, initialEntries, isValidEntry, upsertEntry } from '../lib/diary.js'

const DiaryContext = createContext(null)
export function DiaryProvider({ children }) {
  const room=useSpace()
  if (!room.cloud) return <LocalDiaryProvider>{children}</LocalDiaryProvider>
  const {entries,put}=room
  const saveEntry=({date,mood,text})=>{
    const existing=entries.find(e=>e.date===date && e.author==='me')
    return put('mood_diaries',date,{id:existing?.id||crypto.randomUUID(),date,mood,text})
  }
  const deleteEntry=id=>{
    const entry=entries.find(e=>e.id===id && e.author==='me')
    return entry && put('mood_diaries',entry.date,null)
  }
  const addComment=(entryId,text)=>put('diary_comments',crypto.randomUUID(),{entryId,text})
  return <DiaryContext.Provider value={{entries,saveEntry,deleteEntry,addComment}}>{children}</DiaryContext.Provider>
}

function LocalDiaryProvider({ children }) {
  const [storageError, setStorageError] = useState('')
  const [entries, setEntries] = useState(() => {
    try {
      const saved = LocalAdapter.getItem(STORAGE_KEY)
      if (!saved) return initialEntries
      const parsed = JSON.parse(saved)
      return Array.isArray(parsed) && parsed.every(isValidEntry) ? parsed : initialEntries
    } catch { return initialEntries }
  })
  useEffect(() => {
    try { LocalAdapter.setItem(STORAGE_KEY, JSON.stringify(entries)); setStorageError('') }
    catch { setStorageError('浏览器存储不可用，本次记录暂时保存在当前页面，请勿关闭。') }
  }, [entries])
  const saveEntry = (entry) => setEntries((prev) => upsertEntry(prev, { ...entry, id: crypto.randomUUID() }))
  const deleteEntry = (id) => setEntries((prev) => prev.filter((entry) => entry.id !== id || entry.author !== 'me'))
  const addComment = (id, text) => setEntries((prev) => prev.map((entry) => entry.id === id ? { ...entry, comments: [...(entry.comments || []), { id: crypto.randomUUID(), author: 'me', text }] } : entry))
  return <DiaryContext.Provider value={{ entries, saveEntry, deleteEntry, addComment, storageError }}>{children}</DiaryContext.Provider>
}
export const useDiary = () => useContext(DiaryContext)
