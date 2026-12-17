import { compressImage } from '../lib/compressImage.js'
import { supabase } from './supabase.js'
const bucket = () => supabase.storage.from('withu')
const cache = new Map()
export function clearMedia() { cache.clear() }

export async function signedUrl(path) {
  if (!path || path.includes('..') || !/^[\da-f-]+\/[\da-f-]+\/(meal|avatar|photo|background)\/[\da-f-]+\.(webp|png|jpeg)$/.test(path)) return ''
  const old=cache.get(path)
  if (old?.expires>Date.now()) return old.url
  const {data,error}=await bucket().createSignedUrl(path,1800)
  if(error) throw error
  cache.set(path,{url:data.signedUrl,expires:Date.now()+1500000})
  return data.signedUrl
}

export async function uploadImage(model,file,purpose) {
  const blob = await compressImage(file, purpose === 'meal'
    ? {edge:1600, maxBytes:640 * 1024}
    : {edge:purpose === 'avatar' ? 360 : 1440})
  const path=[model.space.id,model.uid,purpose,crypto.randomUUID()+'.'+blob.type.split('/')[1]].join('/')
  const {error}=await bucket().upload(path,blob,{contentType:blob.type,upsert:false})
  if(error) throw Error('图片上传失败，请检查网络后重试。')
  return path
}
export async function removeImage(path) {
  if (!path?.includes('/')) return
  cache.delete(path)
  const {error}=await bucket().remove([path])
  if(error) throw Error('记录已更新，旧图片暂未清理。')
}
