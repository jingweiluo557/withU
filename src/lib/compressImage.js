const MiB = 1024 ** 2
const formats = ['image/jpeg','image/png','image/webp','image/gif']

// Read at most the header, so phone photos can be downsampled by the decoder.
// Provide a single dimension so the browser preserves aspect ratio and EXIF orientation.
async function resizeHint(file, edge) {
  const fit = (width,height) => Math.max(width,height) <= edge ? {} : width >= height ? {resizeWidth:edge} : {resizeHeight:edge}
  const header = new DataView(await file.slice(0, 128 * 1024).arrayBuffer())
  if (header.byteLength < 24) return {}
  if (header.getUint32(0) === 0x89504e47) return fit(header.getUint32(16), header.getUint32(20))
  if (header.getUint16(0) !== 0xffd8) return {}
  for (let at = 2; at + 9 < header.byteLength && header.getUint8(at) === 0xff;) {
    const marker = header.getUint8(at + 1)
    if (marker === 0xda || marker === 0xd9) break
    if ([0xc0,0xc1,0xc2,0xc3].includes(marker)) return fit(header.getUint16(at+7),header.getUint16(at+5))
    const size = header.getUint16(at+2)
    if (size < 2) break
    at += 2 + size
  }
  return {}
}

async function decode(file, edge) {
  if (typeof createImageBitmap === 'function') {
    const hint = await resizeHint(file, edge)
    try { return await createImageBitmap(file, { ...hint, resizeQuality:'high' }) } catch { /* DOM image fallback */ }
  }
  const url = URL.createObjectURL(file)
  const image = new Image()
  try {
    image.src = url
    await image.decode()
    return image
  } catch {
    throw Error('无法读取这张图片，请换一张清晰的照片。')
  } finally { URL.revokeObjectURL(url) }
}

export async function compressImage(file, { edge = 1440, maxBytes = 2 * MiB } = {}) {
  if (!file || !formats.includes(file.type) || file.size > 15 * MiB)
    throw Error('请选用 15 MB 以内的 JPG、PNG、WebP 或 GIF 图片。')
  const source = await decode(file, edge)
  const canvas = document.createElement('canvas')
  const encode = (type, quality) => new Promise(resolve => canvas.toBlob(resolve,type,quality))
  try {
    const context = canvas.getContext('2d')
    if (!context || !source.width || !source.height) throw Error('图片解码失败，请换一张照片。')
    const scale = Math.min(1, edge / Math.max(source.width,source.height))
    for (const factor of [1, .8, .6, .45, .35, .28]) {
      canvas.width = Math.max(1, Math.round(source.width * scale * factor))
      canvas.height = Math.max(1, Math.round(source.height * scale * factor))
      context.imageSmoothingQuality = 'high'
      context.drawImage(source,0,0,canvas.width,canvas.height)
      for (const quality of [.84, .72, .6]) {
        let blob = await encode('image/webp',quality)
        if (!blob || blob.type !== 'image/webp') blob = await encode('image/jpeg',quality)
        if (blob?.size && blob.size <= maxBytes) return blob
      }
    }
    throw Error('图片压缩失败，请换一张尺寸小些的照片。')
  } finally {
    source.close?.()
    canvas.width = canvas.height = 0
  }
}
