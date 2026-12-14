<script setup>
import { Calendar, Clock } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { weekdayIndex } from '../../utils/dateUtils.js'
import PickerModal from './PickerModal.vue'

const props = defineProps({
  date: { type: String, required: true },
  time: { type: String, default: '' },
  legend: { type: String, default: '날짜와 시간' },
  dateOnly: { type: Boolean, default: false },
})
const emit = defineEmits(['update:date', 'update:time'])

const open = ref('')
const weekdays = ['일', '월', '화', '수', '목', '금', '토']
const dateLabel = computed(() => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(props.date)) return '날짜 선택'
  const [year, month, day] = props.date.split('-')
  return `${year}.${month}.${day} (${weekdays[weekdayIndex(props.date)]})`
})
const timeLabel = computed(() => (props.time ? props.time.slice(0, 5) : '시간 선택'))

function apply(payload) {
  if (payload.date) emit('update:date', payload.date)
  if (payload.time) emit('update:time', payload.time)
}
</script>

<template>
  <fieldset class="picker-set">
    <legend class="legend">{{ legend }}</legend>
    <div class="split">
      <button type="button" class="picker" :aria-label="`${legend} 날짜`" @click="open = 'date'">
        <Calendar :size="18" aria-hidden="true" />
        <span>{{ dateLabel }}</span>
      </button>
      <button v-if="!dateOnly" type="button" class="picker" :aria-label="`${legend} 시간`" @click="open = 'time'">
        <Clock :size="18" aria-hidden="true" />
        <span>{{ timeLabel }}</span>
      </button>
    </div>
    <PickerModal
      :open="open === 'date'"
      mode="date"
      :date="date"
      title="날짜 선택"
      @close="open = ''"
      @pick="apply"
    />
    <PickerModal
      v-if="!dateOnly"
      :open="open === 'time'"
      mode="time"
      :time="time"
      title="시간 선택"
      @close="open = ''"
      @pick="apply"
    />
  </fieldset>
</template>
