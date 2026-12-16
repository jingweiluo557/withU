import { LocalAdapter } from '../adapters/LocalAdapter.js'
import { useSpace } from './SpaceContext.jsx'
import { createContext, useContext, useRef, useState } from 'react'
import { createFitnessMock } from '../data/fitnessMock.js'
import { FITNESS_STORAGE_KEY, finishTraining, restoreFitness, saveFitnessRecord, startTraining, updateTraining } from '../lib/fitness.js'

const FitnessContext = createContext(null)
export function FitnessProvider({ children }) {
  const space=useSpace()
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
    if(space.cloud) return space.save('fitness',next)
    try {
      LocalAdapter.setItem(FITNESS_STORAGE_KEY, JSON.stringify(next))
      reference.current = next; setFitness(next); setStorageError('')
      return true
    } catch { setStorageError('健身记录未能保存，本机存储可能已满，请稍后重试。'); return false }
  }
  const start = (user, content) => commit((previous) => startTraining(previous, user, content))
  const updateActive = (user, content) => commit((previous) => updateTraining(previous, user, content))
  const finish = (user) => commit((previous) => finishTraining(previous, user))
  const save = (values) => commit((previous) => saveFitnessRecord(previous, values))
  const remove = (id) => commit((previous) => ({ ...previous, records: previous.records.filter((item) => item.id !== id), specialDays: previous.specialDays.filter((item) => item.id !== id) }))
  const setSettings = (settings) => commit((previous) => ({ ...previous, settings }))

  return <FitnessContext.Provider value={{ fitness, storageError, start, updateActive, finish, save, remove, setSettings }}>{children}</FitnessContext.Provider>
}
export const useFitness = () => useContext(FitnessContext)
