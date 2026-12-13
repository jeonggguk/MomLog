<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, required: true },
  labelledBy: { type: String, default: 'dialog-title' },
})
const emit = defineEmits(['close'])
const panel = ref(null)
let previous = null

function onKey(event) {
  if (!props.open) return
  if (event.key === 'Escape') emit('close')
  if (event.key !== 'Tab' || !panel.value) return
  const items = panel.value.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
  if (!items.length) return
  const first = items[0]
  const last = items[items.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

watch(() => props.open, (open) => {
  if (open) {
    previous = document.activeElement
    requestAnimationFrame(() => panel.value?.querySelector('button, [href], input')?.focus())
  } else if (previous instanceof HTMLElement) {
    previous.focus()
  }
})

onMounted(() => document.addEventListener('keydown', onKey))
onUnmounted(() => document.removeEventListener('keydown', onKey))
</script>

<template>
  <div v-if="open" class="modal-back" @click.self="emit('close')">
    <div
      ref="panel"
      class="modal"
      role="alertdialog"
      aria-modal="true"
      :aria-labelledby="labelledBy"
    >
      <slot />
    </div>
  </div>
</template>
