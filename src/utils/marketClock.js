const EASTERN_TIME_ZONE = 'America/New_York'

function getEasternParts(date) {
  const values = new Intl.DateTimeFormat('en-US', {
    timeZone: EASTERN_TIME_ZONE,
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  return Object.fromEntries(values.map(({ type, value }) => [type, value]))
}

export function easternDateKey(date = new Date()) {
  const parts = getEasternParts(date)
  return `${parts.year}-${parts.month}-${parts.day}`
}

export function previousTradingDate(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  date.setUTCDate(date.getUTCDate() - 1)
  while (date.getUTCDay() === 0 || date.getUTCDay() === 6) date.setUTCDate(date.getUTCDate() - 1)
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`
}

export function marketClockState(date = new Date()) {
  const parts = getEasternParts(date)
  const dateKey = `${parts.year}-${parts.month}-${parts.day}`
  const minuteOfDay = Number(parts.hour) * 60 + Number(parts.minute)
  const isWeekday = !['Sat', 'Sun'].includes(parts.weekday)
  const openMinute = 9 * 60 + 30
  const closeMinute = 16 * 60
  const isOpen = isWeekday && minuteOfDay >= openMinute && minuteOfDay < closeMinute
  const minute = Math.max(0, Math.min(389, minuteOfDay - openMinute))
  return {
    dateKey,
    isOpen,
    minute,
    isBeforeOpen: isWeekday && minuteOfDay < openMinute,
    isAfterClose: isWeekday && minuteOfDay >= closeMinute,
    isWeekend: !isWeekday,
    timeZone: EASTERN_TIME_ZONE,
  }
}

export function millisecondsUntilMarketClose(date = new Date()) {
  const parts = getEasternParts(date)
  const secondsOfDay = Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second)
  return Math.max(0, (16 * 3600 - secondsOfDay) * 1000 - date.getMilliseconds())
}
