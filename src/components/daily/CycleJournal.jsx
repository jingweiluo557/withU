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

const happy=['#ffda91','M13 21q3 -5 6 0 M27 21q3 -5 6 0','M19 25q4 7 8 0']
const calm=['#e9e4c1','M13 20q3 4 6 0M27 20q3 4 6 0','M20 25q3 3 6 0']
const faces={
  开心:happy,平静:calm,
  疲惫:['#ded6f0','M13 21h6 M27 21h6','M21 26a2 2 0 1 0 4 0a2 2 0 1 0 -4 0'],
  低落:['#cedef1','M16 21v1 M30 21v1','M20 27q3 -4 6 0'],
  烦躁:['#f6b9a6','M13 18l6 3-6 2M33 18l-6 3 6 2','M19 26q2 -4 4 0q2 -4 4 0'],
  焦虑:['#e4cbef','M16 21v1M30 21v1','M21 26h4'],
  睡得好:happy,一般:calm,
  没睡好:['#ffeac8','M13 20q3 4 6 0M27 20q3 4 6 0','M20 26q3 -2 6 0'],
}

function JournalCat({value}){
  const [color,eyes,mouth]=faces[value] || calm
  return <svg className="cj-cat" viewBox="0 0 46 40" aria-hidden="true">
    <path d="M6 19Q1 6 7 6Q11 6 16 10Q23 8 30 10Q41 1 41 10L40 18C49 43 -3 43 6 19Z" fill={color} stroke="#a47861" strokeWidth="1.25"/>
    <path d="M7 11l1 5 4-3M39 11l-1 5-4-3" fill="#d18884"/>
    <path d={eyes+' '+mouth} stroke="#714c43" strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <g fill="#da8279" opacity=".66"><ellipse cx="12" cy="26" rx="3" ry="1.7"/><ellipse cx="34" cy="26" rx="3" ry="1.7"/></g>
    {value==='低落' && <path d="M32 23q-5 7 0 7q5 0 0-7" fill="#91bce4"/>}
    {value==='焦虑' && <path d="M29 17l4 1M17 17l-4 1" stroke="#865c43" strokeLinecap="round"/>}
    {value==='疲惫' && <path d="M23 6h4l-4 4h4m3-8h5l-5 5h5" fill="none" stroke="#8369a5" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round"/>}
  </svg>
}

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
        {values[key]?<JournalCat value={values[key]}/>:<Icon size={29} strokeWidth={1.5}/>}
        <span>{label}<strong>{values[key] || (readOnly?'未记录':'点选')}</strong></span>
        {!readOnly && <ChevronDown size={14}/>}
      </button>)}
    </div>
    {fields.map(([key,label,,choices])=>!readOnly && open===key && <div key={key} role="group" aria-label={label} className={'cj-choices '+key}>
      {[...choices,''].map(v=><button key={v} disabled={saving} aria-pressed={(values[key]||'')===v} onClick={()=>{change(key,v);setOpen('')}}>
        {v && <JournalCat value={v}/>}
        {v||'不记录'}{v && v===values[key] && <Check className="cj-check" size={13}/>}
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
