<script setup>
defineProps({
  label: { type: String, required: true },
  value: { type: String, required: true },
  detail: { type: String, default: '' },
  emoji: { type: String, required: true },
  tone: { type: String, default: '' },
  to: { type: [String, Object], default: null },
})
</script>

<template>
  <component :is="to ? 'router-link' : 'div'" class="summary-item" :class="tone" :to="to">
    <span>{{ emoji }} {{ label }}</span>
    <strong>{{ value }}</strong>
    <small>{{ detail }}</small>
  </component>
</template>
