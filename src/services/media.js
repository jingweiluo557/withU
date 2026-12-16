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
  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type) || file.size>15*1024**2)
    throw Error('请选用 15 MB 以内的 JPG、PNG、WebP 或 GIF 图片。')
  const image=await createImageBitmap(file)
  const canvas=document.createElement('canvas')
  const ratio=Math.min(1,(purpose==='avatar'?360:1440)/Math.max(image.width,image.height))
  canvas.width=Math.max(1,Math.round(image.width*ratio))
  canvas.height=Math.max(1,Math.round(image.height*ratio))
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
  image.close()
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.78))
  if (!blob || blob.size>2*1024**2) throw Error('压缩后的图片仍超过 2 MB，请换一张小一些的图片。')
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
