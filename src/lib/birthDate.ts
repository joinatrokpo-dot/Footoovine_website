// Calendar day in Benin (UTC+1, no daylight saving), as [year, month, day].
const beninToday = (now: Date) => {
  const d = new Date(now.getTime() + 60 * 60 * 1000)
  return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()] as const
}

// A real calendar day (YYYY-MM-DD) of someone aged 18 to 100: the commitment is signed by an adult.
export function isAdultBirthDate(value: unknown, now = new Date()) {
  const m = typeof value === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null
  if (!m) return false
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const day = new Date(Date.UTC(y, mo - 1, d))
  if (day.getUTCFullYear() !== y || day.getUTCMonth() !== mo - 1 || day.getUTCDate() !== d) return false
  const [ty, tm, td] = beninToday(now)
  const age = ty - y - (tm < mo || (tm === mo && td < d) ? 1 : 0)
  return age >= 18 && age <= 100
}

// Latest birth date allowed today (18th birthday), for the date picker's max.
export function latestAdultBirthDate(now = new Date()) {
  const [y, m, d] = beninToday(now)
  return `${y - 18}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}
