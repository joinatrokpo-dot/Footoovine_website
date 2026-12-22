// Calendar day in Benin (UTC+1, no daylight saving), as [year, month, day].
const beninToday = (now: Date) => {
  const d = new Date(now.getTime() + 60 * 60 * 1000)
  return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()] as const
}

// Age in Benin today of a real calendar day (YYYY-MM-DD), or null if the value is not one.
function ageOf(value: unknown, now: Date) {
  const m = typeof value === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null
  if (!m) return null
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const day = new Date(Date.UTC(y, mo - 1, d))
  if (day.getUTCFullYear() !== y || day.getUTCMonth() !== mo - 1 || day.getUTCDate() !== d) return null
  const [ty, tm, td] = beninToday(now)
  return ty - y - (tm < mo || (tm === mo && td < d) ? 1 : 0)
}

// Stored value check: a real day of someone 18 or older. No upper bound, so a saved date never expires.
export function isBirthDateOfAdult(value: unknown, now = new Date()) {
  const age = ageOf(value, now)
  return age !== null && age >= 18
}

// What a seller may type: an adult, and no more than 100 years old (catches typing mistakes).
export function isAdultBirthDate(value: unknown, now = new Date()) {
  const age = ageOf(value, now)
  return age !== null && age >= 18 && age <= 100
}

// Latest birth date allowed today (18th birthday), for the date picker's max.
// On 29 February, 18 years earlier has no such day: the last allowed day is 28 February.
export function latestAdultBirthDate(now = new Date()) {
  const [y, m, d] = beninToday(now)
  const day = Math.min(d, new Date(Date.UTC(y - 18, m, 0)).getUTCDate())
  return `${y - 18}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}
