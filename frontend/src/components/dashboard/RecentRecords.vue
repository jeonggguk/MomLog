<script setup>
import { FileText } from 'lucide-vue-next'
import { displayTime, editLocation, recordSummary } from '../../utils/recordUtils.js'

const props = defineProps({
  records: { type: Array, default: () => [] },
  viewDate: { type: String, required: true },
})

function dotClass(record) {
  if (record.type === 'feeding') {
    if (record.data?.feedingType === 'formula') return 'timeline-formula'
    if (record.data?.feedingType === 'mixed') return 'timeline-mixed'
    return 'timeline-breast'
  }
  if (record.type === 'sleep') return 'timeline-sleep'
  if (record.type === 'diaper') return record.data?.diaperType === 'stool' ? 'timeline-stool' : 'timeline-urine'
  return 'timeline-other'
}

// 왼쪽 시각은 오전·오후와 12시간제로 나눠 보여 준다.
function clockLabel(record) {
  const match = /^(\d{2}):(\d{2})/.exec(displayTime(record, props.viewDate))
  if (!match) return { period: '', time: '--:--' }
  const hour = Number(match[1])
  const hour12 = hour % 12 || 12
  return {
    period: hour < 12 ? '오전' : '오후',
    time: `${String(hour12).padStart(2, '0')}:${match[2]}`,
  }
}
</script>

<template>
  <ul v-if="records.length" class="timeline">
    <li v-for="record in records" :key="record.id" class="timeline-row">
      <time class="timeline-when" :datetime="displayTime(record, viewDate)">
        <span>{{ clockLabel(record).period }}</span>
        <b>{{ clockLabel(record).time }}</b>
      </time>
      <span class="timeline-rail" aria-hidden="true">
        <i class="timeline-dot" :class="dotClass(record)"></i>
      </span>
      <div class="timeline-copy">
        <span>{{ recordSummary(record) }}</span>
      </div>
      <div class="row-actions">
        <router-link class="icon-btn timeline-detail" :to="editLocation(record)" :aria-label="`${recordSummary(record)} 상세 보기`">
          <FileText :size="18" aria-hidden="true" />
        </router-link>
      </div>
    </li>
  </ul>
  <p v-else class="hint chart-empty">이 날에는 기록이 없어요.</p>
</template>
