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
