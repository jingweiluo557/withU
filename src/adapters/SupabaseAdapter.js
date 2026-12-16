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
    const snapshot=await this.rpc('space_snapshot',{known:known||null})
    return !snapshot || snapshot.unbound ? snapshot : project(snapshot,this.uid)
  }
  async write(changes) {
    if(changes.length) await this.rpc('space_commit',{changes})
  }
  manage(action,fields={}) { return this.rpc('manage_space',{action,...fields}) }
  subscribe(room, refresh) {
    // Every record mutation bumps this room's revision in the same transaction.
    const channel=this.client.channel('room:'+room)
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:'spaces',filter:'id=eq.'+room},refresh)
      .subscribe(status=>{ if(status==='SUBSCRIBED') refresh() })
    const visible=()=>{ if(!document.hidden) refresh() }
    const timer=setInterval(visible,10000)
    window.addEventListener('online',visible)
    document.addEventListener('visibilitychange',visible)
    return ()=>{
      this.client.removeChannel(channel)
      clearInterval(timer)
      window.removeEventListener('online',visible)
      document.removeEventListener('visibilitychange',visible)
    }
  }
}
