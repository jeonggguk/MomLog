<script setup>
defineProps({
  date: { type: String, required: true },
  time: { type: String, required: true },
  legend: { type: String, default: '날짜와 시간' },
})
const emit = defineEmits(['update:date', 'update:time'])
</script>

<template>
  <fieldset>
    <legend class="legend">{{ legend }}</legend>
    <div class="split">
      <label class="field">
        <span class="field-label">날짜</span>
        <input
          :value="date"
          type="date"
          required
          @input="emit('update:date', $event.target.value)"
        />
      </label>
      <label class="field">
        <span class="field-label">시간</span>
        <input
          :value="time"
          type="time"
          required
          @input="emit('update:time', $event.target.value)"
        />
      </label>
    </div>
  </fieldset>
</template>
