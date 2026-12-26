import { compressImage } from '../lib/compressImage.js'
import { supabase } from './supabase.js'
const bucket = () => supabase.storage.from('withu')
const cache = new Map()
export function clearMedia() { cache.clear() }
const limits={
  meal:{edge:1080,maxBytes:128*1024},
  photo:{edge:1600,maxBytes:420*1024},
  background:{edge:1440,maxBytes:260*1024},
  avatar:{edge:360,maxBytes:72*1024}
}

export async function signedUrl(path) {
  if (!path || path.includes('..') || !/^[\da-f-]+\/[\da-f-]+\/(meal|avatar|photo|background)\/[\da-f-]+\.(webp|png|jpeg)$/.test(path)) return ''
  const old=cache.get(path)
  if (old?.expires>Date.now()) return old.url
  // Share in-flight requests for repeated avatars and calendar thumbnails.
  for(const [key,entry] of cache)if(entry.expires<=Date.now())cache.delete(key)
  while(cache.size>=180)cache.delete(cache.keys().next().value)
  const url=bucket().createSignedUrl(path,1800).then(({data,error})=>{
    if(error)throw error
    return data.signedUrl
  })
  cache.set(path,{url,expires:Date.now()+1500000})
  try{return await url}catch(error){
    if(cache.get(path)?.url===url)cache.delete(path)
    throw error
  }
}

export async function uploadImage(model,file,purpose) {
  const blob = await compressImage(file,limits[purpose])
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
