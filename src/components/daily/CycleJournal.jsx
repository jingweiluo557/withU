import { useState } from 'react'
import { CloudSun, MoonStar, Mail, ChevronDown, Check, Heart, NotebookPen } from 'lucide-react'
import { useDaily } from '../../context/DailyContext.jsx'
import { useSpace } from '../../context/SpaceContext.jsx'
import { moods, sleep } from '../../lib/cycle.js'
import { dayLabel } from '../../lib/diary.js'

const fields=[
  ['mood','心情',CloudSun,moods],
  ['sleep','昨夜睡眠',MoonStar,sleep],
]
const keys=['mood','sleep','feel','wish']
const match=(a,b)=>keys.every(k=>(a[k]||'')===(b[k]||''))

export function CycleJournal({date,today,note,helping,readOnly,notify,draft,setDraft}) {
  const {savePeriodNote}=useDaily()
  const {saving}=useSpace()
  const [open,setOpen]=useState('')
  const values=readOnly?note:draft || note
  const hasNote=keys.some(k=>note[k])
  const dirty=draft && !match(draft,note)
  const when=date===today?'今天':dayLabel(date)
  const change=(k,v)=>setDraft({...values,[k]:v})
  if(readOnly && !hasNote) return null
  async function save(){
    if(readOnly) return
    const next=Object.fromEntries(keys.map(k=>[k,(values[k]||'').trim()]))
    if(!keys.some(k=>next[k]) && !window.confirm('确定清除这一天的小记和心愿吗？')) return
    if(await savePeriodNote(date,next)){
      setDraft(null)
      setOpen('')
      notify(keys.some(k=>next[k])?'小记已保存':'小记已清除')
    }
  }
  return <section className="dr-card cycle-journal">
    <h3>{helping?'她'+when+'的感受':when+'感觉怎么样'}<NotebookPen size={16}/></h3>
    <div className="cj-pair">
      {fields.map(([key,label,Icon])=><button key={key} className={'cj-tile '+key} disabled={readOnly || saving}
        aria-expanded={open===key} onClick={()=>setOpen(open===key?'':key)}>
        <Icon size={29} strokeWidth={1.5}/>
        <span>{label}<strong>{values[key] || (readOnly?'未记录':'点选')}</strong></span>
        {!readOnly && <ChevronDown size={14}/>}
      </button>)}
    </div>
    {fields.map(([key,label,,choices])=>open===key && <div key={key} role="group" aria-label={label} className={'cj-choices '+key}>
      {[...choices,''].map(v=><button key={v} aria-pressed={(values[key]||'')===v} onClick={()=>{change(key,v);setOpen('')}}>
        {v||'不记录'}{v===values[key] && <Check size={12}/>}
      </button>)}
    </div>)}
    {readOnly ? note.feel && <p className="cj-lines">{note.feel}</p> :
      <textarea rows={2} className="cj-lines" aria-label="身体和心情" placeholder="写下身体和心情的小变化…" value={values.feel||''}
        disabled={saving} maxLength={180} onChange={e=>change('feel',e.target.value)}/>}
    {(!readOnly || note.wish) && <div className="cj-letter">
      <h4><Mail size={17}/>{helping?'她想要的陪伴':'想要的陪伴'}</h4>
      {readOnly?<p>{note.wish}</p>:<textarea rows={2} aria-label="想要的陪伴" placeholder="想一起做什么，或者希望他帮忙的事…"
        value={values.wish||''} disabled={saving} maxLength={120} onChange={e=>change('wish',e.target.value)}/>}
    </div>}
    {!readOnly && <div className="cj-save">
      {dirty && <button disabled={saving} onClick={()=>{setDraft(null);setOpen('')}}>取消</button>}
      <button disabled={!dirty || saving} onClick={save}><Heart size={13}/>{hasNote&&!dirty?'已记下':'保存小记'}</button>
    </div>}
  </section>
}
