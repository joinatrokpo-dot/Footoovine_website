const HOUR = 3_600_000
export const FIRST_NOTICE_DELAY_MS = 6 * HOUR
export const REMINDER_EVERY_MS = 4 * HOUR
export const RETURN_DEADLINE_MS = 48 * HOUR

// Buyer return timeline (CDC): first notice 6 h after "Livraison envoyée", a reminder every 4 h,
// 48 h counted from the first notice actually sent. Reminders follow the last one sent, so a late
// job sends a single catch-up reminder instead of several at once.
export function returnTimeline(firstNoticeAt: Date | null, deliverySentAt: Date, now: Date, lastReminderAt: Date | null = null) {
  const firstNoticeDueAt = new Date(deliverySentAt.getTime() + FIRST_NOTICE_DELAY_MS)
  if (!firstNoticeAt) return { firstNoticeDueAt, nextReminderAt: null, deadlineAt: null, deadlinePassed: false }

  const first = firstNoticeAt.getTime()
  const deadlineAt = new Date(first + RETURN_DEADLINE_MS)
  const deadlinePassed = now.getTime() > deadlineAt.getTime()
  const since = (lastReminderAt ?? firstNoticeAt).getTime() - first
  const slot = first + (Math.floor(since / REMINDER_EVERY_MS) + 1) * REMINDER_EVERY_MS
  const nextReminderAt = deadlinePassed || slot >= deadlineAt.getTime() ? null : new Date(slot)
  return { firstNoticeDueAt, nextReminderAt, deadlineAt, deadlinePassed }
}
