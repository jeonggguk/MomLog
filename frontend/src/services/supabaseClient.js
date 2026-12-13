import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL || ''
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export function isSupabaseConfigured() {
  return Boolean(url && anonKey)
}

const recentCalls = []
let pausedUntil = 0

function noteCall(failed) {
  const now = Date.now()
  recentCalls.push({ time: now, failed })
  while (recentCalls.length && now - recentCalls[0].time > 30000) recentCalls.shift()
  const sample = recentCalls.slice(-10)
  const failureRate = sample.filter((item) => item.failed).length / sample.length
  if (sample.length >= 10 && failureRate >= 0.5) pausedUntil = now + 30000
}

async function guardedFetch(input, init) {
  if (Date.now() < pausedUntil) {
    throw new Error('Supabase 연결이 불안정합니다. 30초 뒤에 다시 시도해 주세요.')
  }
  try {
    const response = await fetch(input, init)
    noteCall(response.status >= 500)
    return response
  } catch (error) {
    noteCall(true)
    throw error
  }
}

export const supabase = isSupabaseConfigured()
  ? createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
    global: { fetch: guardedFetch },
  })
  : null

export function raiseSupabaseError(error, fallback = '요청을 처리하지 못했습니다.') {
  if (!error) return
  const raw = error.message || fallback
  let message = fallback
  if (raw.includes('row-level security')) {
    message = 'Supabase에서 이 표에 접근할 수 없습니다. schema.sql을 실행했는지 확인해 주세요.'
  } else if (raw.includes('Invalid login') || raw.includes('Invalid login credentials')) {
    message = '비밀번호가 올바르지 않습니다.'
  } else if (raw.includes('Failed to fetch') || raw.includes('Network')) {
    message = 'Supabase에 연결하지 못했습니다. 주소와 인터넷 연결을 확인해 주세요.'
  } else if (raw.includes('30초')) {
    message = raw
  }
  const traceId = crypto.randomUUID()
  console.error(JSON.stringify({
    level: 'error',
    traceId,
    message: raw,
    code: error.code || null,
  }))
  const wrapped = new Error(message)
  wrapped.traceId = traceId
  throw wrapped
}
