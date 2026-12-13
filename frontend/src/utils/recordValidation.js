import { assertDate, normalizeTime, seoulDateTime } from './dateUtils.js'

const RECORD_TYPES = [
  'feeding', 'diaper', 'sleep', 'temperature', 'health', 'weight',
  'bath', 'medication', 'vaccination', 'medical', 'memo',
]
const FEEDING_TYPES = ['breast', 'formula', 'mixed']
const SIDES = ['left', 'right', 'both']
const URINE_STATUS = ['normal', 'low', 'very_low', 'other']
const STOOL_COLORS = ['yellow', 'brown', 'green', 'other']
const STOOL_CONSISTENCY = ['loose', 'normal', 'hard']
const STOOL_AMOUNT = ['small', 'normal', 'large']
const TEMP_METHODS = ['ear', 'armpit', 'other']
const SYMPTOMS = ['vomit', 'cough', 'rash', 'other']

function fail(message) {
  throw new Error(message)
}

function cleanText(value, max, label, { required = false } = {}) {
  if (value == null || value === '') {
    if (required) fail(`${label} 항목을 입력해 주세요.`)
    return ''
  }
  if (typeof value !== 'string') fail(`${label} 형식이 올바르지 않습니다.`)
  const text = value.replace(/\u0000/g, '').trim()
  if (!text && required) fail(`${label} 항목을 입력해 주세요.`)
  if (text.length > max) fail(`${label} 항목은 ${max}자 이내로 입력해 주세요.`)
  return text
}

function cleanBoolean(value, label) {
  if (typeof value !== 'boolean') fail(`${label} 값이 올바르지 않습니다.`)
  return value
}

function cleanEnum(value, allowed, label) {
  if (!allowed.includes(value)) fail(`${label} 값이 올바르지 않습니다.`)
  return value
}

function cleanNumber(value, { label, min, max, decimals, required }) {
  if (value == null || value === '') {
    if (required) fail(`${label} 항목을 입력해 주세요.`)
    return null
  }
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number)) fail(`${label}는 숫자여야 합니다.`)
  if (decimals === 0 && !Number.isInteger(number)) fail(`${label}는 정수로 입력해 주세요.`)
  const factor = 10 ** decimals
  const rounded = Math.round(number * factor) / factor
  if (rounded < min || rounded > max) fail(`${label}는 ${min}에서 ${max} 사이여야 합니다.`)
  return rounded
}

function requireDate(value, label) {
  const checked = assertDate(value, label)
  if (!checked.ok) fail(checked.message)
  return value
}

function requireTime(value, label) {
  const time = normalizeTime(value)
  if (!time) fail(`${label}는 HH:mm 형식이어야 합니다.`)
  return time
}

function validateFeeding(data) {
  const feedingType = cleanEnum(data.feedingType, FEEDING_TYPES, '수유 종류')
  const burped = data.burped == null ? null : cleanBoolean(data.burped, '트림 여부')
  if (feedingType === 'breast') {
    if (data.amount != null && data.amount !== '' && Number(data.amount) > 0) {
      fail('모유 수유는 섭취량을 추정해서 적지 않고, 수유 시간으로 기록합니다.')
    }
    return {
      feedingType,
      amount: null,
      breastSide: cleanEnum(data.breastSide, SIDES, '수유 방향'),
      duration: cleanNumber(data.duration, { label: '수유 시간', min: 1, max: 180, decimals: 0, required: true }),
      burped,
    }
  }
  const amount = cleanNumber(data.amount, { label: '섭취량', min: 1, max: 500, decimals: 0, required: true })
  if (feedingType === 'formula') return { feedingType, amount, breastSide: null, duration: null, burped }
  return {
    feedingType,
    amount,
    breastSide: cleanEnum(data.breastSide, SIDES, '수유 방향'),
    duration: cleanNumber(data.duration, { label: '수유 시간', min: 1, max: 180, decimals: 0, required: true }),
    burped,
  }
}

function validateDiaper(data) {
  const diaperType = cleanEnum(data.diaperType, ['urine', 'stool'], '배변 종류')
  const changed = cleanBoolean(data.changed, '기저귀 교체 여부')
  if (diaperType === 'urine') {
    return { diaperType, changed, status: cleanEnum(data.status, URINE_STATUS, '소변 상태') }
  }
  return {
    diaperType,
    changed,
    color: cleanEnum(data.color, STOOL_COLORS, '대변 색상'),
    consistency: cleanEnum(data.consistency, STOOL_CONSISTENCY, '대변 묽기'),
    amount: cleanEnum(data.amount, STOOL_AMOUNT, '대변 양'),
  }
}

function validateSleep(data, recordDate) {
  const status = cleanEnum(data.status, ['ongoing', 'ended'], '수면 상태')
  const startDate = requireDate(data.startDate, '수면 시작 날짜')
  const startTime = requireTime(data.startTime, '수면 시작 시간')
  if (startDate !== recordDate) fail('수면 기록은 잠든 날짜로 저장해야 합니다.')
  if (status === 'ongoing') return { status, startDate, startTime, endDate: null, endTime: null }
  const endDate = requireDate(data.endDate, '수면 종료 날짜')
  const endTime = requireTime(data.endTime, '수면 종료 시간')
  const duration = seoulDateTime(endDate, endTime).getTime() - seoulDateTime(startDate, startTime).getTime()
  if (duration < 60 * 1000) fail('수면 종료는 시작보다 최소 1분 뒤여야 합니다.')
  if (duration > 20 * 60 * 60 * 1000) fail('수면 시간이 20시간을 넘습니다. 시작과 종료 시간을 확인해 주세요.')
  return { status, startDate, startTime, endDate, endTime }
}

function validateByType(type, data, recordDate) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) fail('기록 상세 내용이 필요합니다.')
  if (type === 'feeding') return validateFeeding(data)
  if (type === 'diaper') return validateDiaper(data)
  if (type === 'sleep') return validateSleep(data, recordDate)
  if (type === 'temperature') {
    return {
      celsius: cleanNumber(data.celsius, { label: '체온', min: 34, max: 42, decimals: 1, required: true }),
      method: cleanEnum(data.method, TEMP_METHODS, '측정 방식'),
    }
  }
  if (type === 'weight') return { kg: cleanNumber(data.kg, { label: '체중', min: 0.5, max: 30, decimals: 2, required: true }) }
  if (type === 'health') {
    return { symptom: cleanEnum(data.symptom, SYMPTOMS, '증상'), detail: cleanText(data.detail, 200, '증상 설명') }
  }
  if (type === 'bath') return { duration: cleanNumber(data.duration, { label: '목욕 시간', min: 1, max: 120, decimals: 0, required: true }) }
  if (type === 'medication') {
    return {
      name: cleanText(data.name, 40, '약 이름', { required: true }),
      dose: cleanText(data.dose, 40, '복용량', { required: true }),
      takenTime: data.takenTime ? requireTime(data.takenTime, '복용 시간') : null,
    }
  }
  if (type === 'vaccination') {
    return {
      vaccine: cleanText(data.vaccine, 60, '예방접종 종류', { required: true }),
      organization: cleanText(data.organization, 60, '접종 기관'),
    }
  }
  if (type === 'medical') {
    return {
      hospital: cleanText(data.hospital, 60, '병원명', { required: true }),
      diagnosis: cleanText(data.diagnosis, 200, '진료 내용', { required: true }),
      prescription: cleanText(data.prescription, 300, '처방 및 안내'),
      nextVisit: data.nextVisit ? requireDate(data.nextVisit, '다음 방문일') : '',
    }
  }
  return {
    title: cleanText(data.title, 40, '제목', { required: true }),
    category: cleanEnum(data.category ?? 'general', ['general', 'other'], '메모 분류'),
  }
}

export function validateRecordPayload(body, { previousType = null } = {}) {
  if (!body || typeof body !== 'object') fail('요청 본문이 필요합니다.')
  const date = requireDate(body.date, '기록 날짜')
  const time = requireTime(body.time, '기록 시간')
  const type = previousType ?? body.type
  if (!RECORD_TYPES.includes(type)) fail('지원하지 않는 기록 종류입니다.')
  if (previousType && body.type && body.type !== previousType) {
    fail('기록 종류는 바꿀 수 없습니다. 지운 뒤 다시 남겨 주세요.')
  }
  const memoMax = type === 'memo' || type === 'medical' ? 500 : 300
  const memo = cleanText(body.memo, memoMax, '메모', { required: type === 'memo' })
  return { date, time, type, memo, data: validateByType(type, body.data, date) }
}
