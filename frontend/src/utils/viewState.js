// 뒤로 가기로 돌아온 기록은 forward가 남아 있다. 메뉴로 새로 연 화면과 구분한다.
export function restoredFromHistory() {
  return Boolean(window.history.state?.forward)
}

export function queryMatches(current, next) {
  const keys = new Set([...Object.keys(current || {}), ...Object.keys(next || {})])
  for (const key of keys) {
    if (String(current?.[key] ?? '') !== String(next?.[key] ?? '')) return false
  }
  return true
}
