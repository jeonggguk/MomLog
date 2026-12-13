import { reactive } from 'vue'

export const toastState = reactive({ message: '' })
export const confirmState = reactive({
  open: false,
  title: '',
  message: '',
  confirmLabel: '확인',
  resolve: null,
})

let toastTimer = 0

export function toast(message) {
  toastState.message = message
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toastState.message = ''
  }, 2200)
}

export function confirmDialog({ title, message, confirmLabel = '확인' }) {
  return new Promise((resolve) => {
    confirmState.open = true
    confirmState.title = title
    confirmState.message = message
    confirmState.confirmLabel = confirmLabel
    confirmState.resolve = resolve
  })
}

export function closeConfirm(result) {
  const resolve = confirmState.resolve
  confirmState.open = false
  confirmState.resolve = null
  if (resolve) resolve(result)
}
