import { deletePushSubscription, savePushSubscription } from '@/lib/actions/push'

// Browser side of the push notifications. A device stays "on" across logouts (its browser subscription is
// kept); on the server it belongs to the member signed in on it, or to nobody.
export type PushStatus = 'unsupported' | 'ios-install' | 'denied' | 'off' | 'on'

// Member this device was last saved for.
const OWNER_KEY = 'footoovine_push_owner'

const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const currentSubscription = async () =>
  supported() ? ((await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription()) ?? null) : null

const setOwner = (userId: string | null) => {
  try {
    if (userId) window.localStorage.setItem(OWNER_KEY, userId)
    else window.localStorage.removeItem(OWNER_KEY)
  } catch {
    // Storage blocked: the device is simply saved again at the next page load.
  }
}

const getOwner = () => {
  try {
    return window.localStorage.getItem(OWNER_KEY)
  } catch {
    return null
  }
}

export async function getPushStatus(): Promise<PushStatus> {
  if (!supported()) {
    // iPhone and iPad (which says "Macintosh") only offer push to a site added to the home screen.
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
    return ios && !window.matchMedia('(display-mode: standalone)').matches ? 'ios-install' : 'unsupported'
  }
  if (Notification.permission === 'denied') return 'denied'
  return Notification.permission === 'granted' && (await currentSubscription()) ? 'on' : 'off'
}

const keyBytes = (base64url: string) =>
  Uint8Array.from(atob(base64url.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

// Call it straight from a tap: browsers ignore a permission request that comes later.
export async function enablePush(vapidPublicKey: string, userId: string): Promise<PushStatus> {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off'
  await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' })
  const { pushManager } = await navigator.serviceWorker.ready
  // A leftover subscription may come from older keys: always start from a fresh one.
  await (await pushManager.getSubscription())?.unsubscribe()
  const sub = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(vapidPublicKey) })
  const res = await savePushSubscription(sub.toJSON())
  if (!res.ok) {
    await sub.unsubscribe()
    throw new Error(res.error)
  }
  setOwner(userId)
  return 'on'
}

export async function disablePush() {
  const sub = await currentSubscription()
  setOwner(null)
  if (!sub) return
  // Browser first: even if the server call fails, nothing reaches this device any more.
  await sub.unsubscribe()
  await deletePushSubscription(sub.endpoint)
}

// Before signing out: a shared phone must not keep showing the previous member's orders.
export async function releasePush() {
  try {
    const sub = await currentSubscription()
    setOwner(null)
    if (!sub) return
    const res = await deletePushSubscription(sub.endpoint).catch(() => ({ ok: false }))
    if (!res.ok) await sub.unsubscribe()
  } catch (error) {
    // Never blocks the logout.
    console.error('Notifications de cet appareil', error)
  }
}

// After signing in on a device that already accepted notifications: link it to this member.
export async function claimPush(userId: string) {
  if (getOwner() === userId) return
  const sub = await currentSubscription()
  if (sub && (await savePushSubscription(sub.toJSON())).ok) setOwner(userId)
}
