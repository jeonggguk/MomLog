import { addDays, assertDate, monthDates } from '../utils/dateUtils.js'
import { buildCalendarReport, buildDailyReport, buildRangeReport } from '../utils/statisticsCalc.js'
import { fetchBaby } from './settingsService.js'
import { fetchLatestWeight, fetchRecordsBetween } from './recordService.js'

function requireRange(startDate, endDate) {
  const start = assertDate(startDate, '시작일')
  const end = assertDate(endDate, '종료일')
  if (!start.ok) throw new Error(start.message)
  if (!end.ok) throw new Error(end.message)
  return { startDate, endDate }
}

export async function fetchRange(startDate, endDate) {
  const range = requireRange(startDate, endDate)
  const [records, baby] = await Promise.all([
    fetchRecordsBetween(addDays(range.startDate, -1), range.endDate, { limit: 102 }),
    fetchBaby(),
  ])
  return buildRangeReport(range.startDate, range.endDate, records, baby)
}

export async function fetchDaily(date) {
  const checked = assertDate(date, '날짜')
  if (!checked.ok) throw new Error(checked.message)
  const [records, weight, baby] = await Promise.all([
    fetchRecordsBetween(addDays(date, -2), date),
    fetchLatestWeight(date),
    fetchBaby(),
  ])
  let latestWeight = weight
  if (baby.birthDate && baby.birthWeight && baby.birthDate <= date && (!latestWeight || baby.birthDate > latestWeight.date)) {
    latestWeight = { kg: baby.birthWeight, date: baby.birthDate, birth: true }
  }
  return buildDailyReport(date, records, latestWeight)
}

export async function fetchCalendar(yearValue, monthValue) {
  const year = Number(yearValue)
  const month = Number(monthValue)
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error('달력의 연도와 월을 확인해 주세요.')
  }
  const dates = monthDates(year, month)
  if (!dates.length) throw new Error('달력의 연도와 월을 확인해 주세요.')
  const [records, baby] = await Promise.all([
    fetchRecordsBetween(addDays(dates[0], -1), dates[dates.length - 1]),
    fetchBaby(),
  ])
  return buildCalendarReport(year, month, dates, records, baby)
}
