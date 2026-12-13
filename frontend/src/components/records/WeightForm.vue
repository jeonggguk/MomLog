<script setup>
import { reactive, watch } from 'vue'
import DateTimePicker from '../common/DateTimePicker.vue'
import { seoulToday, seoulTime } from '../../utils/dateUtils.js'

const props = defineProps({
  initial: { type: Object, default: null },
  saving: { type: Boolean, default: false },
})
const emit = defineEmits(['submit', 'dirty'])
const form = reactive({
  date: props.initial?.date || seoulToday(),
  time: props.initial?.time || seoulTime(),
  kg: props.initial?.kg || '',
  memo: '',
})

watch(form, () => emit('dirty', true), { deep: true })

function submit() {
  emit('submit', {
    date: form.date,
    time: form.time,
    type: 'weight',
    memo: form.memo,
    data: { kg: Number(form.kg) },
  })
}
</script>

<template>
  <form class="stack" @submit.prevent="submit">
    <DateTimePicker v-model:date="form.date" v-model:time="form.time" legend="측정 시간" />
    <label class="field">
      <span class="field-label">체중 (kg)</span>
      <input v-model="form.kg" type="number" min="0.5" max="30" step="0.01" required inputmode="decimal" placeholder="예: 3.94" />
    </label>
    <button class="primary" type="submit" :disabled="saving">{{ saving ? '저장 중' : '체중 저장' }}</button>
  </form>
</template>
