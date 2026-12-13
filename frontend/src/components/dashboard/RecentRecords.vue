<script setup>
import { displayTime, editLocation, recordSummary } from '../../utils/recordUtils.js'

defineProps({
  records: { type: Array, default: () => [] },
  viewDate: { type: String, required: true },
})
const emit = defineEmits(['remove'])

function dotClass(record) {
  if (record.type === 'feeding') return 'timeline-feed'
  if (record.type === 'diaper') return 'timeline-diaper'
  if (record.type === 'sleep') return 'timeline-sleep'
  if (record.type === 'temperature' || record.type === 'health') return 'timeline-health'
  return 'timeline-other'
}
</script>

<template>
  <ul v-if="records.length" class="timeline">
    <li v-for="record in records" :key="record.id" class="timeline-row">
      <span class="timeline-dot" :class="dotClass(record)" aria-hidden="true"></span>
      <div class="timeline-copy">
        <strong>{{ displayTime(record, viewDate) }}</strong>
        <span>{{ recordSummary(record) }}</span>
      </div>
      <div class="row-actions">
        <router-link class="icon-btn" :to="editLocation(record)" :aria-label="`${recordSummary(record)} 수정`">✏️</router-link>
        <button type="button" class="icon-btn" :aria-label="`${recordSummary(record)} 삭제`" @click="emit('remove', record)">🗑️</button>
      </div>
    </li>
  </ul>
  <p v-else class="empty">아직 오늘 기록이 없어요. 위의 버튼으로 바로 남겨 보세요.</p>
</template>
