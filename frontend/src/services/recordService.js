import { addDays, assertDate, diffDays, seoulToday } from '../utils/dateUtils.js'
import { validateRecordPayload } from '../utils/recordValidation.js'
import { raiseSupabaseError, supabase } from './supabaseClient.js'

function requireClient() {
  if (!supabase) throw new Error('Supabase 설정이 필요합니다.')
  return supabase
}

export function toRecord(row) {
  const time = String(row.record_time || '')
  return {
    id: row.id,
    type: row.type,
    time: time.length === 5 ? `${time}:00` : time.slice(0, 8),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    createdBy: row.created_by_role,
    updatedBy: row.updated_by_role,
    memo: row.memo || '',
    data: row.data || {},
    fileDate: row.record_date,
  }
}

async function selectBetween(start, end) {
  const client = requireClient()
  const rows = []
  const pageSize = 1000
  let from = 0
  while (true) {
    const query = await client
      .from('records')
      .select('*')
      .gte('record_date', start)
      .lte('record_date', end)
      .order('record_date', { ascending: true })
      .order('record_time', { ascending: true })
      .range(from, from + pageSize - 1)
    raiseSupabaseError(query.error)
    rows.push(...(query.data || []))
    if ((query.data || []).length < pageSize) break
    from += pageSize
  }
  return rows.map(toRecord)
}

function touchesDate(record, date) {
  if (record.type !== 'sleep') return false
  const endDate = record.data.status === 'ended' ? record.data.endDate : seoulToday()
  return record.data.startDate < date && endDate >= date
}

export async function fetchDay(date) {
  const checked = assertDate(date, '날짜')
  if (!checked.ok) throw new Error(checked.message)
  const previous = addDays(date, -1)
  const rows = await selectBetween(previous, date)
  return {
    date,
    records: rows.filter((record) => record.fileDate === date),
    carryoverSleep: rows
      .filter((record) => record.fileDate === previous && touchesDate(record, date))
      .map((record) => ({ ...record, sourceDate: previous })),
  }
}

export async function fetchRecordsBetween(startDate, endDate, { limit = 100 } = {}) {
  const start = assertDate(startDate, '시작일')
  const end = assertDate(endDate, '종료일')
  if (!start.ok) throw new Error(start.message)
  if (!end.ok) throw new Error(end.message)
  const span = diffDays(startDate, endDate)
  if (span < 0) throw new Error('시작일은 종료일보다 늦을 수 없습니다.')
  if (span > limit) throw new Error('한 번에 100일까지만 조회할 수 있습니다.')
  return selectBetween(startDate, endDate)
}

export async function fetchOngoingSleep() {
  const today = seoulToday()
  const client = requireClient()
  const query = await client
    .from('records')
    .select('*')
    .eq('type', 'sleep')
    .gte('record_date', addDays(today, -6))
    .filter('data->>status', 'eq', 'ongoing')
    .order('record_date', { ascending: false })
    .limit(1)
  raiseSupabaseError(query.error)
  const row = query.data?.[0]
  return { record: row ? toRecord(row) : null }
}

export async function fetchLatestWeight(beforeDate) {
  const client = requireClient()
  const query = await client
    .from('records')
    .select('*')
    .eq('type', 'weight')
    .lte('record_date', beforeDate)
    .order('record_date', { ascending: false })
    .order('record_time', { ascending: false })
    .limit(1)
  raiseSupabaseError(query.error)
  const row = query.data?.[0]
  if (!row) return null
  return { kg: Number(row.data.kg), date: row.record_date, birth: false }
}

async function assertNoOtherOngoing(exceptId) {
  const ongoing = await fetchOngoingSleep()
  if (ongoing.record && ongoing.record.id !== exceptId) {
    throw new Error('이미 진행 중인 수면이 있습니다. 깨운 뒤에 새로 재울 수 있어요.')
  }
}

export async function createRecord(payload) {
  const normalized = validateRecordPayload(payload)
  if (normalized.type === 'sleep' && normalized.data.status === 'ongoing') await assertNoOtherOngoing(null)
  const query = await requireClient().from('records').insert({
    record_date: normalized.date,
    record_time: normalized.time,
    type: normalized.type,
    memo: normalized.memo,
    data: normalized.data,
  }).select('*').single()
  raiseSupabaseError(query.error)
  return { record: toRecord(query.data) }
}

export async function updateRecord(date, id, payload) {
  const existingQuery = await requireClient().from('records').select('type').eq('id', id).maybeSingle()
  raiseSupabaseError(existingQuery.error)
  if (!existingQuery.data) throw new Error('수정할 기록을 찾지 못했습니다.')
  const normalized = validateRecordPayload(payload, { previousType: existingQuery.data.type })
  if (normalized.type === 'sleep' && normalized.data.status === 'ongoing') await assertNoOtherOngoing(id)
  const query = await requireClient().from('records').update({
    record_date: normalized.date,
    record_time: normalized.time,
    memo: normalized.memo,
    data: normalized.data,
    updated_at: new Date().toISOString(),
  }).eq('id', id).select('*').single()
  raiseSupabaseError(query.error)
  return { record: toRecord(query.data), previousDate: date }
}

export async function deleteRecord(date, id) {
  const query = await requireClient().from('records').delete().eq('id', id)
  raiseSupabaseError(query.error)
  return { date, id }
}
