<script setup>
defineProps({
  label: { type: String, required: true },
  value: { type: String, required: true },
  detail: { type: String, default: '' },
  icon: { type: String, required: true },
  tone: { type: String, default: '' },
  to: { type: [String, Object], default: null },
})
</script>

<template>
  <component :is="to ? 'router-link' : 'div'" class="summary-item" :class="tone" :to="to">
    <img class="summary-icon" :src="icon" alt="" />
    <span class="summary-copy">
      <span class="summary-label"></span>
      <span>{{ label }}</span>
      <strong>{{ value }}</strong>
      <small>{{ detail }}</small>
    </span>
  </component>
</template>
