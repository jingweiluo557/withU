import {mutation} from '../adapters/model.js'
import {useCallback,useRef,useState,useSyncExternalStore} from 'react'
import {useSpace} from '../context/SpaceContext.jsx'
import {LocalAdapter} from '../adapters/LocalAdapter.js'

// Each item uses its own versioned row. Non-date study_days keys follow the
// existing garden/votes and avatar/status convention. Private rows stay private.
const event='with-u:shelf'
function listen(fn){
  window.addEventListener(event,fn)
  window.addEventListener('storage',fn)
  return ()=>{window.removeEventListener(event,fn);window.removeEventListener('storage',fn)}
}
function localRows(raw){
  const rows=JSON.parse(raw)
  if(!Array.isArray(rows))throw Error()
  return rows.map(r=>({...r,key:r.key||r.id,by:r.by||'me'}))
}
function read(key){
  try{return LocalAdapter.getItem(key)||'[]'}catch{return '[]'}
}
export function useShelf(group,personal=false,override){
  const room=useSpace()
  const prefix='book/'+group+'/'
  const table=override||(personal?'user_settings':'study_days')
  const local='with-u.'+group+'.v1'
  const raw=useSyncExternalStore(listen,()=>room.cloud?'[]':read(local))
  const [error,warn]=useState('')
  const [busy,setBusy]=useState(false)
  const lock=useRef(false)
  let rows=[]
  if(room.cloud){
    rows=(room.rows?.[table]||[]).filter(r=>override||r.id.startsWith(prefix))
      .map(r=>({...r.payload,key:override?r.id:r.id.slice(prefix.length),by:r.user_id===room.uid?'me':'partner',uid:r.user_id,updated:r.version||r.updated_at}))
    if(group==='wishes'){
      const seen=new Set()
      rows=rows.filter(r=>!r.key.startsWith('date-')||(!seen.has(r.key)&&seen.add(r.key)))
    }
  }else{
    try{rows=localRows(raw)}catch{rows=[]}
  }
  const write=useCallback(async(key,value,uid)=>{
    if(lock.current||room.saving)return false
    lock.current=true;setBusy(true);warn('')
    try{
      if(room.cloud){
        // Shared wishes have per-owner primary keys. Keep both rows consistent
        // if both people added the same match before either saw the other's write.
        const twins=group==='wishes'&&key.startsWith('date-')?room.rows.wishes.filter(r=>r.id===key):[]
        const saved=twins.length>1
          ?await room.commit(twins.map(r=>mutation(room,table,key,value,r.user_id)))
          :await room.put(table,override?key:prefix+key,value,uid)
        if(!saved)throw Error()
      }else{
        const before=localRows(read(local))
        const next=before.filter(r=>r.key!==key)
        if(value)next.push({...value,...(group==='wishes'?{id:key}:{}),key,by:'me',updated:new Date().toISOString()})
        LocalAdapter.setItem(local,JSON.stringify(next))
        window.dispatchEvent(new Event(event))
      }
      return true
    }catch{
      warn('没能保存，请检查连接或存储空间后重试。')
      return false
    }finally{lock.current=false;setBusy(false)}
  },[room,table,override,prefix,local,group])
  return {rows,write,error,busy:busy||room.saving}
}
