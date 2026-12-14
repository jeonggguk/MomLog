const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

export function seoulParts(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const pick = (type) => parts.find((part) => part.type === type)?.value ?? ''
  let hour = pick('hour')
  if (hour === '24') hour = '00'
  return {
    date: `${pick('year')}-${pick('month')}-${pick('day')}`,
    time: `${hour}:${pick('minute')}`,
  }
}

export function seoulToday() {
  return seoulParts().date
}

export function seoulTime() {
  return seoulParts().time
}

export function assertDate(value, label = '날짜') {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return { ok: false, message: `${label}는 YYYY-MM-DD 형식이어야 합니다.` }
  }
  const [year, month, day] = value.split('-').map(Number)
  if (year < 2000 || year > 2100) return { ok: false, message: `${label} 범위가 올바르지 않습니다.` }
  const utc = new Date(Date.UTC(year, month - 1, day))
  const valid = utc.getUTCFullYear() === year && utc.getUTCMonth() === month - 1 && utc.getUTCDate() === day
  if (!valid) return { ok: false, message: `${label}가 실제 달력에 없습니다.` }
  return { ok: true, value }
}

export function normalizeTime(value) {
  if (typeof value !== 'string') return null
  const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value.trim())
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  const second = Number(match[3] ?? '0')
  if (hour > 23 || minute > 59 || second > 59) return null
  const pad = (number) => String(number).padStart(2, '0')
  return `${pad(hour)}:${pad(minute)}:${pad(second)}`
}

export function seoulDateTime(date, time) {
  const normalized = normalizeTime(time)
  if (!normalized || !assertDate(date).ok) return null
  return new Date(`${date}T${normalized}+09:00`)
}

export function eachDate(start, end) {
  const dates = []
  let cursor = start
  while (cursor <= end) {
    dates.push(cursor)
    cursor = addDays(cursor, 1)
  }
  return dates
}

export function monthDates(year, month) {
  const start = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-01`
  if (!assertDate(start).ok) return []
  const dates = []
  let cursor = start
  while (cursor.slice(0, 7) === start.slice(0, 7)) {
    dates.push(cursor)
    cursor = addDays(cursor, 1)
  }
  return dates
}

export function addDays(dateStr, amount) {
  const [year, month, day] = dateStr.split('-').map(Number)
  const utc = new Date(Date.UTC(year, month - 1, day + amount))
  return utc.toISOString().slice(0, 10)
}

export function diffDays(start, end) {
  const ms = Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)
  return Math.round(ms / 86400000)
}

export function weekdayIndex(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay()
}

export function formatKoreanDate(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number)
  return `${year}년 ${month}월 ${day}일 (${WEEKDAYS[weekdayIndex(dateStr)]})`
}

export function formatShortDate(dateStr) {
  const [, month, day] = dateStr.split('-')
  return `${Number(month)}.${Number(day)} (${WEEKDAYS[weekdayIndex(dateStr)]})`
}

export function formatDottedDate(dateStr) {
  const [year, month, day] = dateStr.split('-')
  return `${year}.${Number(month)}.${Number(day)} (${WEEKDAYS[weekdayIndex(dateStr)]})`
}

export function formatDuration(minutes) {
  if (minutes == null || Number.isNaN(minutes)) return '기록 없음'
  const rounded = Math.max(0, Math.round(minutes))
  const hours = Math.floor(rounded / 60)
  const mins = rounded % 60
  if (hours && mins) return `${hours}시간 ${mins}분`
  if (hours) return `${hours}시간`
  return `${mins}분`
}

export function ageLabel(birthDate, today = seoulToday()) {
  if (!birthDate) return '출생일 미설정'
  const days = diffDays(birthDate, today)
  if (days < 0) return '출생일을 확인해 주세요'
  if (days === 0) return '태어난 날'
  return `생후 ${days}일`
}

export function monthLabel(year, month) {
  return `${year}년 ${month}월`
}

export function shiftMonth(year, month, amount) {
  const date = new Date(Date.UTC(year, month - 1 + amount, 1))
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 }
}

export function rangeFromPreset(preset, today = seoulToday()) {
  if (preset === '7d') return { startDate: addDays(today, -6), endDate: today }
  if (preset === '30d') return { startDate: addDays(today, -29), endDate: today }
  if (preset === '28d') return { startDate: addDays(today, -27), endDate: today }
  return { startDate: addDays(today, -89), endDate: today }
}
