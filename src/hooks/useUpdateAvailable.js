import {useEffect,useState} from 'react'

// An installed web app can resume the same document for days. Never reload it
// automatically: an open editor or a timer settlement may still be in flight.
export function useUpdateAvailable(){
  const [available,setAvailable]=useState(false)
  useEffect(()=>{
    if(!import.meta.env.PROD || available)return
    let previous=-Infinity,disposed=false
    async function check(){
      if(document.hidden || !navigator.onLine || performance.now()-previous<30000)return
      previous=performance.now()
      try {
        const url=new URL(import.meta.env.BASE_URL+'version.json',location.origin)
        url.searchParams.set('v',Math.floor(Date.now()/60000))
        const res=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(8000)})
        if(!res.ok)return
        const {buildTime}=await res.json()
        if(!disposed && Number.isSafeInteger(buildTime) && buildTime>__WITHU_BUILD__)setAvailable(true)
      }catch{ /* A failed update check must not interrupt focus or sync. */ }
    }
    check()
    const interval=setInterval(check,300000)
    window.addEventListener('pageshow',check)
    document.addEventListener('visibilitychange',check)
    return ()=>{
      disposed=true
      clearInterval(interval)
      window.removeEventListener('pageshow',check)
      document.removeEventListener('visibilitychange',check)
    }
  },[available])
  return available
}

export function reloadLatest(){
  const url=new URL(location.href)
  url.searchParams.set('update',Date.now())
  location.replace(url.href)
}
