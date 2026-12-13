import { formatDuration } from './dateUtils.js'

const FEEDING = { breast: '모유', formula: '분유', mixed: '혼합' }
const SIDE = { left: '왼쪽', right: '오른쪽', both: '양쪽' }
const URINE = { normal: '정상', low: '약간 적음', very_low: '매우 적음', other: '기타' }
const COLOR = { yellow: '노란색', brown: '갈색', green: '초록색', other: '기타' }
const TEXTURE = { loose: '묽음', normal: '보통', hard: '단단함' }
const AMOUNT = { small: '적음', normal: '보통', large: '많음' }
const METHOD = { ear: '귀 체온계', armpit: '액와 체온계', other: '기타' }
const SYMPTOM = { vomit: '구토', cough: '기침', rash: '발진', other: '기타' }
const AUTHOR = { father: '아빠', mother: '엄마' }

export function authorName(role) {
  return AUTHOR[role] || ''
}

export function recordTitle(record) {
  if (record.type === 'feeding') return '수유'
  if (record.type === 'diaper') return record.data.diaperType === 'stool' ? '대변' : '소변'
  if (record.type === 'sleep') return '수면'
  if (record.type === 'temperature') return '체온'
  if (record.type === 'weight') return '체중'
  if (record.type === 'health') return '건강'
  if (record.type === 'bath') return '목욕'
  if (record.type === 'medication') return '투약'
  if (record.type === 'vaccination') return '예방접종'
  if (record.type === 'medical') return '병원 진료'
  return record.data?.title || '메모'
}

export function recordGlyph(record) {
  if (record.type === 'feeding') return '🍼'
  if (record.type === 'diaper') return record.data.diaperType === 'stool' ? '💩' : '💧'
  if (record.type === 'sleep') return '🌙'
  if (record.type === 'temperature') return '🌡️'
  if (record.type === 'weight') return '⚖️'
  if (record.type === 'bath') return '🛁'
  if (record.type === 'medication') return '💊'
  if (record.type === 'vaccination') return '💉'
  if (record.type === 'medical') return '🏥'
  if (record.type === 'health') return '🤒'
  return '📝'
}

export function recordSummary(record) {
  const data = record.data || {}
  if (record.type === 'feeding') {
    if (data.feedingType === 'breast') return `모유 ${SIDE[data.breastSide] || ''} ${data.duration || 0}분`.trim()
    if (data.feedingType === 'formula') return `분유 ${data.amount}ml`
    return `혼합 ${data.amount}ml · ${SIDE[data.breastSide] || ''} ${data.duration}분`.trim()
  }
  if (record.type === 'diaper' && data.diaperType === 'urine') {
    return `소변 ${URINE[data.status] || ''}${data.changed ? ' · 교체' : ''}`
  }
  if (record.type === 'diaper') {
    return `대변 ${COLOR[data.color] || ''} · ${TEXTURE[data.consistency] || ''} · ${AMOUNT[data.amount] || ''}`
  }
  if (record.type === 'sleep') {
    if (data.status === 'ongoing') return '수면 중'
    const start = new Date(`${data.startDate}T${data.startTime}+09:00`)
    const end = new Date(`${data.endDate}T${data.endTime}+09:00`)
    const minutes = Math.round((end.getTime() - start.getTime()) / 60000)
    return Number.isFinite(minutes) ? `수면 ${formatDuration(minutes)}` : '수면'
  }
  if (record.type === 'temperature') return `${data.celsius}°C · ${METHOD[data.method] || ''}`
  if (record.type === 'weight') return `${data.kg}kg`
  if (record.type === 'health') return SYMPTOM[data.symptom] || '건강'
  if (record.type === 'bath') return `목욕 ${data.duration}분`
  if (record.type === 'medication') return `${data.name} ${data.dose}`
  if (record.type === 'vaccination') return data.vaccine
  if (record.type === 'medical') return data.hospital
  return record.memo || '메모'
}

export function editLocation(record) {
  const date = record.fileDate || record.sourceDate
  if (record.type === 'weight') {
    return { name: 'growth', query: { id: record.id, date } }
  }
  const extra = ['bath', 'medication', 'vaccination', 'medical', 'health', 'memo']
  let tab = record.type
  if (record.type === 'diaper') tab = record.data.diaperType === 'stool' ? 'stool' : 'urine'
  if (extra.includes(record.type)) tab = 'memo'
  return { name: 'record', query: { id: record.id, date, tab } }
}

export function displayTime(record, viewDate) {
  if (record.type === 'sleep' && record.sourceDate && record.data.status === 'ended' && record.data.endDate === viewDate) {
    return record.data.endTime.slice(0, 5)
  }
  return (record.time || '').slice(0, 5)
}

export { FEEDING, SIDE, URINE, COLOR, TEXTURE, AMOUNT, METHOD, SYMPTOM }
