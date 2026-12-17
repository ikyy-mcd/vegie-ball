export function normalizeImageUrl(value) {
  const imageUrl = typeof value === 'string' ? value.trim() : ''
  if (!imageUrl) return imageUrl

  let url
  try {
    url = new URL(imageUrl)
  } catch {
    return imageUrl
  }

  if (!['drive.google.com', 'www.drive.google.com'].includes(url.hostname)) return imageUrl

  const filePathMatch = url.pathname.match(/\/file\/d\/([^/]+)/)
  const queryIdPath = /^\/(?:open|uc|thumbnail)\/?$/.test(url.pathname)
  const fileId = filePathMatch?.[1] || (queryIdPath ? url.searchParams.get('id') : null)
  if (!fileId || !/^[A-Za-z0-9_-]+$/.test(fileId)) return imageUrl

  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1600`
}
