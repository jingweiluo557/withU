import {useDaily} from './DailyContext.jsx'
import {linkTraining} from '../lib/trainingLink.js'
import {changesFor} from '../adapters/model.js'
import { LocalAdapter } from '../adapters/LocalAdapter.js'
import { useSpace } from './SpaceContext.jsx'
import { createContext, useContext, useRef, useState } from 'react'
import { createFitnessMock } from '../data/fitnessMock.js'
import { FITNESS_STORAGE_KEY, finishTraining, restoreFitness, saveFitnessRecord, startTraining, updateTraining } from '../lib/fitness.js'

const FitnessContext = createContext(null)
export function FitnessProvider({ children }) {
  const space=useSpace()
  const {data,commitLocal}=useDaily()
  const [local, setFitness] = useState(() => {
    if(space.cloud) return null
    try { return restoreFitness(LocalAdapter.getItem(FITNESS_STORAGE_KEY)) }
    catch { return createFitnessMock() }
  })
  const fitness=space.cloud?space.fitness:local
  const reference = useRef(fitness)
  reference.current=fitness
  const [storageError, setStorageError] = useState('')

  function commit(update) {
    const next = update(reference.current)
    if (next === reference.current) return false
    const daily=linkTraining(data,reference.current,next)
    if(space.cloud) return space.commit([
      ...changesFor(space,'fitness',next),...changesFor(space,'daily',daily)
    ])
    try {
      LocalAdapter.setItem(FITNESS_STORAGE_KEY, JSON.stringify(next))
      if(daily!==data && !commitLocal(daily)){
        LocalAdapter.setItem(FITNESS_STORAGE_KEY, JSON.stringify(reference.current))
        throw Error('LOCAL_SAVE_FAILED')
      }
      reference.current = next; setFitness(next); setStorageError('')
      return true
    } catch { setStorageError('健身记录未能保存，本机存储可能已满，请稍后重试。'); return false }
  }
  const start = (user, content) => commit((previous) => startTraining(previous, user, content))
  const updateActive = (user, content) => commit((previous) => updateTraining(previous, user, content))
  const discard = (user,id) => commit(prev=>prev.active[user]?.id===id?
    {...prev,active:{...prev.active,[user]:null}}:prev)
  const finish = (user) => commit((previous) => finishTraining(previous, user))
  const save = (values) => commit((previous) => saveFitnessRecord(previous, values))
  async function addComment(record, value) {
    const text = value.trim()
    const current = reference.current
    const items = record.special ? current.specialDays : current.records
    if (!text || text.length > 300 || !items.some(item => item.id === record.id && item.user === record.user)) return false
    const id = crypto.randomUUID()
    if (space.cloud) {
      const ownerId = space.people[record.user]?.user_id
      if (!ownerId) return false
      return space.put('notifications', id, {
        kind: 'fitness-comment', recordId: record.id, ownerId, text,
        message: '在 ' + record.date.slice(5).replace('-', '/') + ' 的训练小记里留了言',
      })
    }
    const comment = {id, text, recordId:record.id, owner:record.user, author:'me', time:new Date().toISOString()}
    return commit(previous => ({ ...previous, comments:[...previous.comments,comment] }))
  }
  const remove = (id) => commit((previous) => ({ ...previous, comments:previous.comments.filter(c => c.recordId !== id), records: previous.records.filter((item) => item.id !== id), specialDays: previous.specialDays.filter((item) => item.id !== id) }))
  const setSettings = (settings) => commit((previous) => ({ ...previous, settings }))

  return <FitnessContext.Provider value={{ fitness, storageError, start, updateActive, finish, discard, save, remove, addComment, setSettings }}>{children}</FitnessContext.Provider>
}
export const useFitness = () => useContext(FitnessContext)
