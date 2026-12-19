import { createClient } from 'npm:@supabase/supabase-js@2.120.1'
import webpush from 'npm:web-push@3.6.7'
import { timingSafeEqual } from 'node:crypto'
import { dispatch } from './dispatch.js'

const env = (key: string) => Deno.env.get(key) || ''
const secret = new TextEncoder().encode(env('WITHU_CRON_SECRET'))

// The scheduler uses a dedicated shared secret, never an end user's JWT.
Deno.serve(async request => {
  const given = new TextEncoder().encode(request.headers.get('x-withu-cron') || '')
  if (request.method !== 'POST' || secret.length < 32 || given.length !== secret.length ||
    !timingSafeEqual(given, secret)) return new Response('Forbidden', {status:403})
  try {
    const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
      auth:{persistSession:false,autoRefreshToken:false}
    })
    webpush.setVapidDetails(env('VAPID_SUBJECT'), env('VAPID_PUBLIC_KEY'), env('VAPID_PRIVATE_KEY'))
    const count = await dispatch(db, (sub: object, body: string) =>
      webpush.sendNotification(sub, body, {TTL:600, urgency:'normal', timeout:10000}))
    return Response.json({processed:count})
  } catch {
    return new Response('Dispatch failed', {status:500})
  }
})
