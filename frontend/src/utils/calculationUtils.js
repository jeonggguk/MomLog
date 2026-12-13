export function formatClockFromMinutes(minutes) {
  if (minutes == null) return '기록 없음'
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (!hours) return `${mins}분`
  if (!mins) return `${hours}시간`
  return `${hours}시간 ${mins}분`
}

export function chartLabel(dateStr) {
  const [, month, day] = dateStr.split('-')
  return `${Number(month)}/${Number(day)}`
}
