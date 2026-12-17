import { trainingTitle } from '../lib/fitness.js'
import {DAILY_QA_KEY,keyOf} from '../lib/questions.js'
import { useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { useSpace } from '../context/SpaceContext.jsx'
import { Sheet } from './Sheet.jsx'
import { LocalAdapter } from '../adapters/LocalAdapter.js'
import { dateKey, isValidEntry, initialEntries } from '../lib/diary.js'
import { initialQaQuestions } from '../data/qaMock.js'
import { initialDailyRecords } from '../data/dailyMock.js'
import { isDate } from '../lib/daily.js'

function localData() {
  const get=name=>JSON.parse(LocalAdapter.getItem('with-u.'+name+'.v1')||'null')
  return {format:'with-u-local-1',diary:get('diary'),qa:get('qa'),dailyQa:JSON.parse(LocalAdapter.getItem(DAILY_QA_KEY)||'null'),daily:get('daily'),fitness:get('fitness'),
    background:LocalAdapter.getItem('pomodoro_bg'),photos:get('photos'),wishes:get('wishes')}
}
function exportJson(data) {
  const link=document.createElement('a')
  const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
  link.href=url;link.download='with-u-'+dateKey(new Date())+'.json';link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}

// Never assign old partner records to the current account. Only import into empty slots.
function candidates(data,room) {
  if(data.format!=='with-u-local-1') throw Error('请选择本地模式导出的文件。')
  const list=[]
  const add=(table,id,payload,label)=>{
    if(!room.rows[table].some(r=>r.id===id && r.user_id===room.uid))list.push({table,id,payload,label})
  }
  for(const e of data.diary||[]) {
    if(e.author==='me' && isValidEntry(e) && !initialEntries.some(s=>s.id===e.id && s.text===e.text && s.mood===e.mood))
      add('mood_diaries',e.date,{id:crypto.randomUUID(),date:e.date,text:e.text,mood:e.mood},e.date+' · '+e.text)
  }
  for(const q of data.qa||[]) {
    const original=initialQaQuestions.find(x=>x.id===q.id)
    const text=q.answers?.me?.text
    if(original && typeof text==='string' && text && text!==original.answers.me?.text) add('qa_answers',String(q.id),{text},'问答 '+q.id+' · '+text)
  }
  for(const q of data.dailyQa?.questions||[]) {
    const text=q.answers?.me?.text
    const matching=room.questions.find(item=>q.date===item.date && q.question===item.question)
    if(matching && typeof text==='string' && text.trim() && text.length<=1000)
      add('qa_answers',keyOf(q.date),{text},q.date+' · '+q.question+' '+text)
  }
  for(const w of data.daily?.weight||[]) {
    if(isDate(w.date) && Number.isFinite(w.me) && !initialDailyRecords.weight.some(v=>v.date===w.date && v.me===w.me))
      add('weight_records',w.date,{kg:w.me},w.date+' · '+w.me+' kg')
  }
  for(const r of data.fitness?.records||[]) {
    if(r.user==='me' && typeof r.id==='string' && !r.id.startsWith('fitness-') && isDate(r.date) && typeof r.mainTag==='string' && Array.isArray(r.subTags) && r.subTags.every(v=>typeof v==='string') && Number.isFinite(r.durationMin))
      add('fitness_records',r.id,r,r.date+' · '+trainingTitle(r))
  }
  return list
}
export function Transfer({notify}) {
  const room=useSpace()
  const [list,set]=useState(null)
  const [error,fail]=useState('')
  async function read(e) {
    const file=e.target.files?.[0]
    e.target.value=''
    if(!file)return
    try {set(candidates(JSON.parse(await file.text()),room));fail('')}
    catch{notify('请使用本地模式导出的有效 JSON 文件。')}
  }
  if(!room.cloud) return <button className="soft-button" onClick={()=>exportJson(localData())}><Download size={14}/>导出本机数据</button>
  return <><div className="tool-row"><button onClick={()=>exportJson({format:'with-u-cloud-1',space:room.space,rows:room.rows})}><Download size={14}/>导出记录</button>
    <label className="flex cursor-pointer items-center gap-1"><Upload size={14}/>导入本机记录<input type="file" accept=".json" className="sr-only" onChange={read}/></label></div>
    <p>云端导出仅含文字、数值和文件路径。请另行备份照片。</p>
    {list && <Sheet title="选择要导入的记录" onClose={()=>set(null)}>
      <p className="cloud-note">仅导入本人的新增日记、问答、体重和健身。已有记录会跳过。已勾选的内容对另一半可见。</p>
      <form onSubmit={async e=>{
        e.preventDefault()
        const items=new FormData(e.currentTarget).getAll('items').map(i=>list[Number(i)])
        if(!items.length || items.length>500){fail('请选择 1–500 条记录。');return}
        if(await room.commit(items)){set(null);notify('已导入 '+items.length+' 条记录。')}
      }}><ul className="cloud-list">{list.map((x,i)=><li key={i}><label><input type="checkbox" name="items" value={i}/> {x.label}</label></li>)}</ul>
        {!list.length && <p>没有待导入的新记录。</p>}{error && <p role="alert">{error}</p>}
        <button disabled={!list.length} className="primary-button">确认导入所选内容</button></form>
    </Sheet>}</>
}
