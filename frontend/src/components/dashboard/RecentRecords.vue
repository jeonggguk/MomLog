<script setup>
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
          <svg class="timeline-detail-icon" viewBox="0 0 32 32" aria-hidden="true">
            <rect x="4.5" y="5" width="17.5" height="21" rx="6" fill="#F6F1FF" stroke="#CDBEF6" stroke-width="1.6" />
            <path d="M9 12.2h8.2M9 16.2h5.6" fill="none" stroke="#B79AF2" stroke-width="1.7" stroke-linecap="round" />
            <path d="M20.6 17.6c.9-1.5 3.2-1.1 3.2.8 0 2.1-3.2 4.4-3.2 4.4s-3.2-2.3-3.2-4.4c0-1.9 2.3-2.3 3.2-.8z" fill="#F48CB6" />
          </svg>
        </router-link>
      </div>
    </li>
  </ul>
  <p v-else class="hint chart-empty">이 날에는 기록이 없어요.</p>
</template>
