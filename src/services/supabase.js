import { createClient } from '@supabase/supabase-js'
import { disablePush } from './timerPush.js'
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY
export const cloud = Boolean(url || key)
export const supabase = cloud && url && key && !key.startsWith('sb_secret_') ? createClient(url,key,{
  auth:{flowType:'pkce',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true},
}) : null

export async function login() {
  const {error} = await supabase.auth.signInWithOAuth({provider:'github',
    options:{redirectTo:new URL(import.meta.env.BASE_URL,location.origin).href}})
  if(error) throw error
}
export async function logout() {
  // Revoke this browser's push endpoint before its authenticated session is gone.
  await disablePush(supabase).catch(()=>{})
  return supabase.auth.signOut({scope:'local'})
}
