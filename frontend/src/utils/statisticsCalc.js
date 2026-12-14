import { addDays, eachDate, seoulDateTime, seoulToday } from './dateUtils.js'

function average(values) {
  if (!values.length) return null
  return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10
}

function intervalMinutes(record, now) {
  if (record.type !== 'sleep') return null
  const start = seoulDateTime(record.data.startDate, record.data.startTime)
  const end = record.data.status === 'ended'
    ? seoulDateTime(record.data.endDate, record.data.endTime)
    : now
  if (!start || !end || end <= start) return null
  return { start, end }
}

function overlapMinutes(interval, date) {
  if (!interval) return 0
  const dayStart = seoulDateTime(date, '00:00:00')
  const dayEnd = seoulDateTime(addDays(date, 1), '00:00:00')
  const from = Math.max(interval.start.getTime(), dayStart.getTime())
  const to = Math.min(interval.end.getTime(), dayEnd.getTime())
  if (to <= from) return 0
  return Math.round((to - from) / 60000)
}

export function groupByDate(records) {
  const docs = new Map()
  for (const record of records) {
    const date = record.fileDate
    if (!docs.has(date)) docs.set(date, [])
    docs.get(date).push(record)
  }
  return docs
}

export function summarizeDay(date, records, previousRecords, now) {
  const feedings = records.filter((record) => record.type === 'feeding')
  const amounts = feedings.map((record) => record.data.amount).filter((amount) => typeof amount === 'number')
  // 기록된 양만 분유로 보고, 모유 양은 추정하지 않는다. 모유는 수유 시간으로 남긴다.
  const measured = (type) => feedings
    .filter((record) => record.data?.feedingType === type && typeof record.data?.amount === 'number')
    .reduce((sum, record) => sum + record.data.amount, 0)
  const nursing = (type) => feedings
    .filter((record) => record.data?.feedingType === type && typeof record.data?.duration === 'number')
    .reduce((sum, record) => sum + record.data.duration, 0)
  const diapers = records.filter((record) => record.type === 'diaper')
  const urine = diapers.filter((record) => record.data.diaperType === 'urine')
  const stool = diapers.filter((record) => record.data.diaperType === 'stool')
  const sleeps = [...previousRecords, ...records].filter((record) => record.type === 'sleep')
  const sleepMinutes = sleeps.reduce((sum, record) => sum + overlapMinutes(intervalMinutes(record, now), date), 0)
  const hasSleep = sleeps.some((record) => overlapMinutes(intervalMinutes(record, now), date) > 0)
  const weights = records.filter((record) => record.type === 'weight')
  const times = feedings
    .map((record) => {
      const [hour, minute] = record.time.split(':').map(Number)
      return hour * 60 + minute
    })
    .sort((left, right) => left - right)
  const gaps = []
  for (let index = 1; index < times.length; index += 1) gaps.push(times[index] - times[index - 1])
  if (!records.length && !hasSleep) return null
  return {
    date,
    feedingAmountMl: amounts.length ? amounts.reduce((sum, amount) => sum + amount, 0) : null,
    formulaAmountMl: measured('formula') + measured('mixed'),
    breastAmountMl: measured('breast'),
    breastMinutes: nursing('breast') + nursing('mixed'),
    feedingCount: feedings.length ? feedings.length : null,
    breastCount: feedings.filter((record) => record.data.feedingType === 'breast').length,
    formulaCount: feedings.filter((record) => record.data.feedingType === 'formula').length,
    mixedCount: feedings.filter((record) => record.data.feedingType === 'mixed').length,
    urineCount: urine.length ? urine.length : null,
    stoolCount: stool.length ? stool.length : null,
    sleepMinutes: hasSleep ? sleepMinutes : null,
    weightKg: weights.length ? weights[weights.length - 1].data.kg : null,
    feedingIntervalMinutes: gaps.length ? Math.round(average(gaps)) : null,
  }
}

function collectWeights(docs) {
  const weights = []
  for (const [date, records] of docs) {
    records.filter((record) => record.type === 'weight').forEach((record) => {
      weights.push({
        id: record.id,
        date,
        time: record.time.slice(0, 5),
        kg: record.data.kg,
        fileDate: date,
      })
    })
  }
  return weights.sort((left, right) => (left.date === right.date ? left.time.localeCompare(right.time) : left.date.localeCompare(right.date)))
}

export function buildRangeReport(start, end, records, baby) {
  const now = new Date()
  const docs = groupByDate(records)
  const days = []
  for (const date of eachDate(start, end)) {
    const summary = summarizeDay(date, docs.get(date) || [], docs.get(addDays(date, -1)) || [], now)
    if (summary) days.push(summary)
  }
  const weights = collectWeights(docs)
  if (baby?.birthDate && baby.birthWeight && baby.birthDate >= start && baby.birthDate <= end) {
    weights.unshift({
      id: 'birth',
      date: baby.birthDate,
      time: (baby.birthTime || '00:00').slice(0, 5),
      kg: baby.birthWeight,
      fileDate: null,
      birth: true,
    })
  }
  const breast = days.reduce((sum, day) => sum + day.breastCount + day.mixedCount / 2, 0)
  const formula = days.reduce((sum, day) => sum + day.formulaCount + day.mixedCount / 2, 0)
  const ratioTotal = breast + formula
  return {
    startDate: start,
    endDate: end,
    days,
    weights: weights.filter((item) => item.date >= start && item.date <= end),
    summary: {
      avgFeedingAmountMl: average(days.map((day) => day.feedingAmountMl).filter((value) => value != null)),
      avgFeedingIntervalMinutes: average(days.map((day) => day.feedingIntervalMinutes).filter((value) => value != null)),
      avgSleepMinutes: average(days.map((day) => day.sleepMinutes).filter((value) => value != null)),
      avgUrineCount: average(days.map((day) => day.urineCount).filter((value) => value != null)),
      avgStoolCount: average(days.map((day) => day.stoolCount).filter((value) => value != null)),
      breastPercent: ratioTotal ? Math.round((breast / ratioTotal) * 100) : null,
      formulaPercent: ratioTotal ? Math.round((formula / ratioTotal) * 100) : null,
    },
  }
}

export function buildDailyReport(date, records, latestWeight) {
  const now = new Date()
  const today = seoulToday()
  const docs = groupByDate(records)
  const dayRecords = docs.get(date) || []
  const summary = summarizeDay(date, dayRecords, docs.get(addDays(date, -1)) || [], now)
  const base = summary || {
    date,
    feedingAmountMl: null,
    feedingCount: null,
    breastCount: 0,
    formulaCount: 0,
    mixedCount: 0,
    urineCount: null,
    stoolCount: null,
    sleepMinutes: null,
    weightKg: null,
    feedingIntervalMinutes: null,
  }
  const ongoing = dayRecords.concat(docs.get(addDays(date, -1)) || []).find((record) => (
    record.type === 'sleep' && record.data.status === 'ongoing' && record.data.startDate <= today
  ))
  return {
    ...base,
    latestWeight,
    ongoingSleep: ongoing ? { ...ongoing, fileDate: ongoing.fileDate || ongoing.data.startDate } : null,
  }
}

export function buildCalendarReport(year, month, dates, records, baby) {
  const range = buildRangeReport(dates[0], dates[dates.length - 1], records, baby)
  const byDate = new Map(range.days.map((day) => [day.date, day]))
  const docs = groupByDate(records)
  const days = dates.flatMap((date) => {
    const dayRecords = docs.get(date) || []
    const summary = byDate.get(date)
    if (!dayRecords.length && !summary) return []
    const markers = new Set()
    for (const record of dayRecords) {
      if (record.type === 'feeding') markers.add('feeding')
      else if (record.type === 'diaper') markers.add('diaper')
      else if (record.type === 'sleep') markers.add('sleep')
      else if (record.type === 'temperature' || record.type === 'health') markers.add('health')
      else markers.add('other')
    }
    if (summary?.sleepMinutes && !markers.has('sleep')) markers.add('sleep')
    return [{
      date,
      markers: [...markers],
      summary: summary && {
        feedingAmountMl: summary.feedingAmountMl,
        feedingCount: summary.feedingCount,
        urineCount: summary.urineCount,
        stoolCount: summary.stoolCount,
        sleepMinutes: summary.sleepMinutes,
      },
    }]
  })
  return { year, month, days }
}
