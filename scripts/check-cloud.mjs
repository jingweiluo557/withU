const {VITE_SUPABASE_URL:url, VITE_SUPABASE_PUBLISHABLE_KEY:key=''}=process.env
if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url))
  throw Error('Configure SUPABASE_URL before publishing')
let isPublic=/^sb_publishable_[\w-]+$/.test(key)
if(!isPublic && key.split('.').length===3) {
  try { isPublic=JSON.parse(Buffer.from(key.split('.')[1],'base64url')).role==='anon' }
  catch { isPublic=false }
}
if(!isPublic) throw Error('Only a Supabase publishable key or legacy anon key is allowed')
