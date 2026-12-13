<script setup>
defineProps({
  modelValue: { default: undefined },
  options: { type: Array, required: true },
  label: { type: String, required: true },
  columns: { type: Number, default: 3 },
})
const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <div
    class="choice-grid"
    role="radiogroup"
    :aria-label="label"
    :style="{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }"
  >
    <button
      v-for="option in options"
      :key="`${option.value}`"
      type="button"
      class="choice"
      role="radio"
      :aria-checked="modelValue === option.value"
      @click="emit('update:modelValue', option.value)"
    >
      <i v-if="option.dot" class="dot" :style="{ background: option.dot }" aria-hidden="true"></i>
      <span v-if="option.emoji" class="choice-emoji" :style="option.scale ? { fontSize: option.scale } : null" aria-hidden="true">{{ option.emoji }}</span>
      <span>{{ option.label }}</span>
    </button>
  </div>
</template>
