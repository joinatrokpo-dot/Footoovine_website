export const MAX_ARTICLE_PHOTOS = 8
export const MAX_ARTICLE_PHOTO_BYTES = 10 * 1024 * 1024

export function validateArticlePhotos(
  files: File[],
  { required = false }: { required?: boolean } = {},
): string | null {
  if (required && files.length === 0) {
    return 'Ajoutez au moins une photo.'
  }
  if (files.length > MAX_ARTICLE_PHOTOS) {
    return `${MAX_ARTICLE_PHOTOS} photos au maximum.`
  }
  const oversized = files.find((file) => file.size > MAX_ARTICLE_PHOTO_BYTES)
  if (oversized) {
    return `Chaque photo doit faire moins de 10 Mo (${oversized.name} dépasse la limite).`
  }
  return null
}

export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`
  }
  return `${Math.max(1, Math.round(bytes / 1024))} Ko`
}

// Browser-side: shrinks a photo to ≤ 1400 px JPEG before upload, so 8 photos fit in one request
// (Next caps Server Action bodies, Vercel caps any request at 4.5 MB). Falls back to the original file
// when the browser cannot decode it (e.g. HEIC outside Safari) or when shrinking does not help.
export async function shrinkPhoto(file: File, maxSide = 1400, quality = 0.8): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#fff' // JPEG has no transparency: white instead of black behind PNG cut-outs
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.jpg`, { type: 'image/jpeg' })
  } catch {
    return file
  }
}
