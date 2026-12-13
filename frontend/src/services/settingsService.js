import { assertDate, normalizeTime } from '../utils/dateUtils.js'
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
    hasProfileImage: Boolean(row?.profile_path),
    profileFileName: row?.profile_path || '',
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
  const current = await client().from('baby').select('profile_path').eq('id', 1).maybeSingle()
  raiseSupabaseError(current.error)
  const query = await client().from('baby').upsert({
    id: 1,
    name,
    birth_date: birthDate,
    birth_time: birthTime,
    birth_weight: birthWeight,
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

// 저장 경로는 고정하고, 화면에 보여줄 이름은 사용자가 고른 파일명만 남긴다.
function displayFileName(fileName) {
  const base = String(fileName || '').replace(/\\/g, '/').split('/').pop() || ''
  const cleaned = base.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 120)
  return cleaned || PHOTO_PATH
}

// 새 사진을 올리기 전에 버킷에 남아 있는 이전 프로필 사진을 지운다.
async function removeExistingPhotos() {
  const bucket = client().storage.from(PHOTO_BUCKET)
  const listed = await bucket.list('', { limit: 100 })
  const names = listed.error
    ? [PHOTO_PATH]
    : (listed.data || []).filter((item) => item.id && item.name).map((item) => item.name)
  if (!names.includes(PHOTO_PATH)) names.push(PHOTO_PATH)
  const removed = await bucket.remove(names)
  if (removed.error) raiseSupabaseError(removed.error, '기존 사진을 지우지 못했습니다.')
}

export async function uploadPhoto(dataUrl, fileName) {
  const blob = dataUrlToBlob(dataUrl)
  await removeExistingPhotos()
  const uploaded = await client().storage.from(PHOTO_BUCKET).upload(PHOTO_PATH, blob, {
    contentType: 'image/jpeg',
    cacheControl: '0',
  })
  raiseSupabaseError(uploaded.error, '사진을 올리지 못했습니다.')
  await ensureBabyRow()
  const query = await client().from('baby').update({
    profile_path: displayFileName(fileName),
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
  const downloaded = await client().storage.from(PHOTO_BUCKET).download(
    PHOTO_PATH,
    { cacheNonce: Date.now() },
    { cache: 'no-store' },
  )
  if (downloaded.error) return ''
  return URL.createObjectURL(downloaded.data)
}
