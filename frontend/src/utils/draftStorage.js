function keyOf(name) {
  return `babylog-draft:${name}`
}

export function loadDraft(name) {
  try {
    return JSON.parse(sessionStorage.getItem(keyOf(name)) || 'null')
  } catch {
    return null
  }
}

export function saveDraft(name, value) {
  sessionStorage.setItem(keyOf(name), JSON.stringify(value))
}

export function clearDraft(name) {
  sessionStorage.removeItem(keyOf(name))
}

export function loadPref() {
  try {
    return JSON.parse(localStorage.getItem('babylog-pref') || '{}')
  } catch {
    return {}
  }
}

export function savePref(patch) {
  const next = { ...loadPref(), ...patch }
  localStorage.setItem('babylog-pref', JSON.stringify(next))
}
