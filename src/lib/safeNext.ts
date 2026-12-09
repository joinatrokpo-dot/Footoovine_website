// Only same-site paths after login: "/x" yes; "//evil", "/\evil" (browsers read "\" as "/"),
// control characters or anything resolving to another origin fall back to `fallback`.
export function safeNext(next: string | undefined | null, fallback = '/'): string {
  if (!next || !next.startsWith('/') || /[\\\u0000-\u001f\u007f]/.test(next)) return fallback
  const base = 'https://footoovine.invalid'
  try {
    const url = new URL(next, base)
    return url.origin === base ? url.pathname + url.search + url.hash : fallback
  } catch {
    return fallback
  }
}
