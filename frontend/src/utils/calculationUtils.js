function roundTo(value, digits) {
  const factor = 10 ** digits
  return Math.round((Number(value) + Number.EPSILON) * factor) / factor
}

// 분은 소수 첫째 자리에서 반올림해 정수 분으로 끊는다. 60분이 되면 시간으로 올린다.
export function formatClockFromMinutes(minutes) {
  if (minutes == null || Number.isNaN(Number(minutes))) return '기록 없음'
  const total = Math.max(0, roundTo(minutes, 0))
  const hours = Math.floor(total / 60)
  const mins = total % 60
  if (hours && mins) return `${hours}시간 ${mins}분`
  if (hours) return `${hours}시간`
  return `${mins}분`
}

// 수유량은 소수 둘째 자리에서 반올림해 한 자리까지 보여 준다.
export function formatOneDecimal(value) {
  if (value == null || Number.isNaN(Number(value))) return null
  const rounded = roundTo(value, 1)
  const text = rounded.toFixed(1)
  return text.endsWith('.0') ? text.slice(0, -2) : text
}

// 횟수는 소수 첫째 자리에서 반올림해 정수로 보여 준다.
export function formatRoundedCount(value) {
  if (value == null || Number.isNaN(Number(value))) return null
  return String(roundTo(value, 0))
}

export function chartLabel(dateStr) {
  const [, month, day] = dateStr.split('-')
  return `${Number(month)}/${Number(day)}`
}
