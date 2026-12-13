<script setup>
import { Calendar, Clock } from 'lucide-vue-next'
import { computed } from 'vue'
import { weekdayIndex } from '../../utils/dateUtils.js'

const props = defineProps({
  date: { type: String, required: true },
  time: { type: String, required: true },
  legend: { type: String, default: '날짜와 시간' },
})
const emit = defineEmits(['update:date', 'update:time'])

const weekdays = ['일', '월', '화', '수', '목', '금', '토']
const dateLabel = computed(() => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(props.date)) return '날짜 선택'
  const [year, month, day] = props.date.split('-')
  return `${year}.${month}.${day} (${weekdays[weekdayIndex(props.date)]})`
})
const timeLabel = computed(() => (props.time ? props.time.slice(0, 5) : '시간 선택'))

// 보이는 글자를 눌러도 브라우저 날짜·시간 선택창이 열리게 한다.
function openPicker(event) {
  const input = event.currentTarget
  if (typeof input.showPicker !== 'function') return
  try {
    input.showPicker()
  } catch {
    input.focus()
  }
}
</script>

<template>
  <fieldset class="picker-set">
    <legend class="legend">{{ legend }}</legend>
    <div class="split">
      <label class="picker">
        <Calendar :size="18" aria-hidden="true" />
        <span aria-hidden="true">{{ dateLabel }}</span>
        <input
          class="picker-native"
          :value="date"
          type="date"
          required
          :aria-label="`${legend} 날짜`"
          @click="openPicker"
          @input="emit('update:date', $event.target.value)"
          @change="emit('update:date', $event.target.value)"
        />
      </label>
      <label class="picker">
        <Clock :size="18" aria-hidden="true" />
        <span aria-hidden="true">{{ timeLabel }}</span>
        <input
          class="picker-native"
          :value="time"
          type="time"
          required
          :aria-label="`${legend} 시간`"
          @click="openPicker"
          @input="emit('update:time', $event.target.value)"
          @change="emit('update:time', $event.target.value)"
        />
      </label>
    </div>
  </fieldset>
</template>
