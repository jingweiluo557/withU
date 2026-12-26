import { project } from './model.js'

export class SupabaseAdapter {
  constructor(client, uid) {
    this.client = client
    this.uid = uid
  }
  async rpc(name, args) {
    const {data,error}=await this.client.rpc(name,args).abortSignal(AbortSignal.timeout(20000))
    if (error) throw error
    return data
  }
  async read(known) {
    // Small spaces keep the original protocol. Never persist private rows or
    // share cached data across logins. A forced refresh bypasses all tags.
    if(this.months && known){
      try{
        const data=await this.rpc('space_months',{known,tags:Object.fromEntries([...this.months.keys()].map(k=>[k,true]))})
        if(!data)return null
        if(data.unbound){this.months=null;return data}
        const next=new Map(),rows={daily_questions:data.questions}
        for(const [table,groups] of Object.entries(data.parts)){
          rows[table]=groups.flatMap(([tag,fresh])=>{
            const values=fresh??this.months.get(tag)
            if(!Array.isArray(values))throw Error('INCOMPLETE_MONTH')
            next.set(tag,values)
            return values
          })
        }
        const model=project({...data,rows},this.uid)
        this.months=next
        return model
      }catch(error){
        if(!['PGRST202','42883'].includes(error.code)&&error.message!=='INCOMPLETE_MONTH')throw error
        this.legacy=true
        this.months=null
        known=null
      }
    }
    const snapshot=await this.rpc('space_snapshot',{known:known||null})
    if(!snapshot)return null
    this.months=null
    if(snapshot.unbound)return snapshot
    if(!this.legacy && Object.values(snapshot.rows).reduce((n,rows)=>n+rows.length,0)>=400)this.months=new Map()
    return project(snapshot,this.uid)
  }
  async write(changes) {
    if(changes.length) await this.rpc('space_commit',{changes})
  }
  manage(action,fields={}) { return this.rpc('manage_space',{action,...fields}) }
  subscribe(room, refresh, role, showOnline) {
    let joined=false, disposed=false, tracked=false, attempt=0
    const visible=()=>!document.hidden && navigator.onLine
    const clear=()=>showOnline({})
    // Presence groups connections, not people. Multiple tabs can share a role.
    // Only send the room role, never a profile, user id or activity.
    const sync=()=>{
      if(disposed || !joined || !tracked || !visible()) return
      const roles=new Set(Object.values(channel.presenceState()).flat().map(entry=>entry.role))
      showOnline({owner:roles.has('owner'),partner:roles.has('partner')})
    }
    const track=async active=>{
      if(disposed || !joined || active===tracked) return
      const current=++attempt
      tracked=active
      if(!active) clear()
      try {
        const result=await (active?channel.track({role}):channel.untrack())
        if(result==='ok') return
      } catch { /* retry on next poll or reconnect */ }
      if(!disposed && current===attempt){
        tracked=!active
        clear()
      }
    }
    // Every record mutation bumps this room's revision in the same transaction.
    const channel=this.client.channel('room:'+room)
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:'spaces',filter:'id=eq.'+room},refresh)
      .on('presence',{event:'sync'},sync)
    channel.subscribe(status=>{
      if(disposed) return
      joined=status==='SUBSCRIBED'
      attempt++
      tracked=false
      clear()
      if(joined){
        track(visible())
        refresh()
      }
    })
    const update=()=>{
      track(visible())
      if(visible()) refresh()
    }
    const leave=()=>track(false)
    const timer=setInterval(update,10000)
    window.addEventListener('online',update)
    window.addEventListener('offline',leave)
    window.addEventListener('pageshow',update)
    window.addEventListener('pagehide',leave)
    document.addEventListener('visibilitychange',update)
    return ()=>{
      disposed=true
      this.client.removeChannel(channel)
      clearInterval(timer)
      window.removeEventListener('online',update)
      window.removeEventListener('offline',leave)
      window.removeEventListener('pageshow',update)
      window.removeEventListener('pagehide',leave)
      document.removeEventListener('visibilitychange',update)
    }
  }
}
