import { X, ArrowLeft, Heart, Check, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Sheet } from './Sheet.jsx'
import { MoodFace } from './Illustrations.jsx'
import { MOODS, dateKey, dayLabel, moodById, moodCatFor } from '../lib/diary.js'
import { useDiary } from '../context/DiaryContext.jsx'
import { useSpace } from '../context/SpaceContext.jsx'

export function MoodPicker({ date, variant, onSelect, onClose }) {
  const isToday = date === dateKey(new Date())
  return <Sheet title={`Hi，你${isToday ? '今天' : '那天'}的心情怎么样？`} subtitle={`${dayLabel(date)} · 每一种心情，都值得被温柔对待。`} onClose={onClose} className="mood-picker">
    <div className="mood-options">{MOODS.map((mood) => <button key={mood.id} onClick={() => onSelect(mood.id)} className="mood-option" aria-label={`选择${mood.label}`}><MoodFace mood={mood.id} variant={variant} size={65}/><span>{mood.label}</span></button>)}</div>
    <div className="picker-bottom"><span>不用总是开心，做你自己就好。</span><button className="picker-close" onClick={onClose} aria-label="关闭心情选择"><X size={20}/></button></div>
  </Sheet>
}

export function DiaryComposer({ date, onClose, onSaved, edit = false }) {
  const { entries, saveEntry } = useDiary()
  const variant = moodCatFor(useSpace().people)
  const existing = entries.find((entry) => entry.date === date && entry.author === 'me')
  const [mood, setMood] = useState(edit ? existing?.mood : null)
  const [text, setText] = useState(existing?.text || '')
  const [error, setError] = useState('')
  if (!mood) return <MoodPicker date={date} variant={variant} onSelect={setMood} onClose={onClose}/>
  const info = moodById(mood)
  const when = date === dateKey(new Date()) ? '今天' : '那天'
  const save = async (event) => {
    event.preventDefault()
    if (!text.trim()) { setError(`写下一点${when}的小事，再把它收藏起来吧。`); return }
    if(await saveEntry({ date, mood, text: text.trim() })===false) return
    onSaved()
  }
  return <Sheet title={existing ? `再添一点，${when}的回忆` : '写下这一刻的小心事'} subtitle={`${dayLabel(date)} · 只属于我们的小世界`} onClose={onClose} className="composer-sheet">
    <form onSubmit={save}>
      <button type="button" className="selected-mood" onClick={() => setMood(null)}><MoodFace mood={mood} variant={variant} size={57}/><span><b>{when}有一点{info.label}</b><small>{info.note.replace('今天', when)}</small></span><ChevronRight size={17}/></button>
      <label className="sr-only" htmlFor="diary-text">日记内容</label><textarea id="diary-text" value={text} onChange={(event) => { setText(event.target.value); setError('') }} placeholder={'发生了什么想和 TA 分享的小事？\n一顿好吃的饭、一朵好看的云，或者只是想你了……'} rows={7} maxLength={1200}/>
      <div className="composer-meta"><span><Heart size={12}/> 分享给最特别的那个人</span><span>{text.length} / 1200</span></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="primary-button" type="submit"><Check size={17}/>收藏这份心情</button><button className="text-button composer-back" type="button" onClick={() => setMood(null)}><ArrowLeft size={13}/>重新选个心情</button>
    </form>
  </Sheet>
}
