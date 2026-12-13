import { assertDate, normalizeTime } from '../utils/dateUtils.js'
import { validateRecordPayload } from '../utils/recordValidation.js'
import { raiseSupabaseError, supabase } from './supabaseClient.js'

const PHOTO_BUCKET = 'baby-photos'
const PHOTO_PATH = 'profile.jpg'

function client() {
  if (!supabase) throw new Error('Supabase 설정이 필요합니다.')
  return supabase
}

function toBaby(row) {
  return {
    name: row?.name || '',
    birthDate: row?.birth_date || '',
    birthTime: row?.birth_time || '',
    birthWeight: row?.birth_weight == null ? null : Number(row.birth_weight),
    theme: row?.theme === 'dark' ? 'dark' : 'light',
    notifications: {
      enabled: Boolean(row?.notifications?.enabled),
      feedingIntervalHours: [2, 3, 4].includes(Number(row?.notifications?.feedingIntervalHours))
        ? Number(row.notifications.feedingIntervalHours)
        : 3,
    },
    hasProfileImage: Boolean(row?.profile_path),
    updatedAt: row?.updated_at || null,
  }
}

export async function fetchBaby() {
  const babyQuery = await client().from('baby').select('*').eq('id', 1).maybeSingle()
  raiseSupabaseError(babyQuery.error)
  return toBaby(babyQuery.data)
}

export async function updateBaby(input) {
  const name = typeof input.name === 'string' ? input.name.replace(/\u0000/g, '').trim() : ''
  if (name.length > 20) throw new Error('아기 이름은 20자 이내로 입력해 주세요.')
  let birthDate = input.birthDate || null
  if (birthDate) {
    const checked = assertDate(birthDate, '출생일')
    if (!checked.ok) throw new Error(checked.message)
  }
  let birthTime = input.birthTime || null
  if (birthTime) {
    birthTime = normalizeTime(birthTime)
    if (!birthTime) throw new Error('출생 시간은 HH:mm 형식이어야 합니다.')
    birthTime = birthTime.slice(0, 5)
  }
  let birthWeight = input.birthWeight
  if (birthWeight === '' || birthWeight == null) birthWeight = null
  else {
    birthWeight = Number(birthWeight)
    if (!Number.isFinite(birthWeight) || birthWeight < 0.5 || birthWeight > 8) {
      throw new Error('출생 체중은 0.5kg에서 8kg 사이로 입력해 주세요.')
    }
    birthWeight = Math.round(birthWeight * 100) / 100
  }
  const hours = Number(input.notifications?.feedingIntervalHours ?? 3)
  if (![2, 3, 4].includes(hours)) throw new Error('수유 알림 간격은 2시간, 3시간, 4시간 중에서 고를 수 있습니다.')
  const current = await client().from('baby').select('profile_path').eq('id', 1).maybeSingle()
  raiseSupabaseError(current.error)
  const query = await client().from('baby').upsert({
    id: 1,
    name,
    birth_date: birthDate,
    birth_time: birthTime,
    birth_weight: birthWeight,
    theme: input.theme === 'dark' ? 'dark' : 'light',
    notifications: { enabled: Boolean(input.notifications?.enabled), feedingIntervalHours: hours },
    profile_path: current.data?.profile_path || null,
    updated_at: new Date().toISOString(),
  }).select('*').single()
  raiseSupabaseError(query.error)
  return fetchBaby()
}

function dataUrlToBlob(dataUrl) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || '')
  if (!match) throw new Error('JPG, PNG, WEBP 사진만 올릴 수 있습니다.')
  const binary = atob(match[2])
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
  if (bytes.length > 800 * 1024) throw new Error('사진은 800KB 이하로 줄여 주세요.')
  return new Blob([bytes], { type: 'image/jpeg' })
}

async function ensureBabyRow() {
  const current = await client().from('baby').select('id').eq('id', 1).maybeSingle()
  raiseSupabaseError(current.error)
  if (current.data) return
  const inserted = await client().from('baby').insert({ id: 1 })
  raiseSupabaseError(inserted.error)
}

export async function uploadPhoto(dataUrl) {
  const blob = dataUrlToBlob(dataUrl)
  const uploaded = await client().storage.from(PHOTO_BUCKET).upload(PHOTO_PATH, blob, {
    upsert: true,
    contentType: 'image/jpeg',
  })
  raiseSupabaseError(uploaded.error, '사진을 올리지 못했습니다.')
  await ensureBabyRow()
  const query = await client().from('baby').update({
    profile_path: PHOTO_PATH,
    updated_at: new Date().toISOString(),
  }).eq('id', 1).select('*').single()
  raiseSupabaseError(query.error)
  return fetchBaby()
}

export async function deletePhoto() {
  const removed = await client().storage.from(PHOTO_BUCKET).remove([PHOTO_PATH])
  raiseSupabaseError(removed.error, '사진을 지우지 못했습니다.')
  const query = await client().from('baby').update({
    profile_path: null,
    updated_at: new Date().toISOString(),
  }).eq('id', 1)
  raiseSupabaseError(query.error)
  return fetchBaby()
}

export async function fetchPhotoUrl() {
  const downloaded = await client().storage.from(PHOTO_BUCKET).download(PHOTO_PATH)
  if (downloaded.error) return ''
  return URL.createObjectURL(downloaded.data)
}

export async function downloadBackup() {
  const baby = await fetchBaby()
  const records = []
  const pageSize = 1000
  let from = 0
  while (true) {
    const query = await client()
      .from('records')
      .select('*')
      .order('record_date')
      .order('record_time')
      .range(from, from + pageSize - 1)
    raiseSupabaseError(query.error)
    records.push(...(query.data || []))
    if ((query.data || []).length < pageSize) break
    from += pageSize
  }
  const payload = {
    version: 2,
    exportedAt: new Date().toISOString(),
    baby: {
      name: baby.name,
      birthDate: baby.birthDate,
      birthTime: baby.birthTime,
      birthWeight: baby.birthWeight,
      theme: baby.theme,
      notifications: baby.notifications,
    },
    records,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'babylog-backup.json'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export async function restoreBackup(payload) {
  if (!payload || payload.version !== 2 || !Array.isArray(payload.records)) {
    throw new Error('복원 파일 형식을 확인해 주세요. Supabase용 백업 파일이어야 합니다.')
  }
  if (payload.records.length > 20000) throw new Error('복원 범위가 너무 큽니다.')
  const rows = payload.records.map((record) => {
    const valid = validateRecordPayload({
      date: record.record_date || record.date,
      time: record.record_time || record.time,
      type: record.type,
      memo: record.memo,
      data: record.data,
    })
    const row = {
      record_date: valid.date,
      record_time: valid.time,
      type: valid.type,
      memo: valid.memo,
      data: valid.data,
    }
    if (typeof record.id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(record.id)) {
      row.id = record.id
    }
    return row
  })
  const removed = await client().from('records').delete().not('id', 'is', null)
  raiseSupabaseError(removed.error, '기존 기록을 비우지 못했습니다.')
  for (let index = 0; index < rows.length; index += 200) {
    const inserted = await client().from('records').insert(rows.slice(index, index + 200))
    raiseSupabaseError(inserted.error, '복원 중 기록을 저장하지 못했습니다.')
  }
  if (payload.baby) await updateBaby(payload.baby)
  return { restored: rows.length }
}
