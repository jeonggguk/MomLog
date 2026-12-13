<script setup>
defineProps({
  modelValue: { default: undefined },
  options: { type: Array, required: true },
  label: { type: String, required: true },
  columns: { type: Number, default: 3 },
  variant: { type: String, default: 'card' },
})
const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <div
    class="choice-grid"
    :class="`choice-${variant}`"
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
      :disabled="Boolean(option.disabled)"
      @click="option.disabled || emit('update:modelValue', option.value)"
    >
      <i v-if="option.dot" class="dot" :style="{ background: option.dot }" aria-hidden="true"></i>
      <img v-if="option.image" class="choice-image" :src="option.image" alt="" />
      <span v-else-if="option.emoji" class="choice-emoji" :style="option.scale ? { fontSize: option.scale } : null" aria-hidden="true">{{ option.emoji }}</span>
      <span>{{ option.label }}</span>
    </button>
  </div>
</template>
