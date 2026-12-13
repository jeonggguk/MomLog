<script setup>
import { displayTime, editLocation, recordGlyph, recordSummary, recordTitle } from '../../utils/recordUtils.js'

defineProps({
  records: { type: Array, default: () => [] },
  viewDate: { type: String, required: true },
})
const emit = defineEmits(['remove'])
</script>

<template>
  <ul v-if="records.length" class="record-list">
    <li v-for="record in records" :key="record.id" class="record-row">
      <span class="glyph" aria-hidden="true">{{ recordGlyph(record) }}</span>
      <div>
        <strong>{{ displayTime(record, viewDate) }} {{ recordTitle(record) }}</strong>
        <p>{{ recordSummary(record) }}</p>
      </div>
      <div class="row-actions">
        <router-link class="icon-btn" :to="editLocation(record)" :aria-label="`${recordTitle(record)} 수정`">✏️</router-link>
        <button type="button" class="icon-btn" :aria-label="`${recordTitle(record)} 삭제`" @click="emit('remove', record)">🗑️</button>
      </div>
    </li>
  </ul>
  <p v-else class="empty">아직 오늘 기록이 없어요. 아래 버튼으로 바로 남겨 보세요.</p>
</template>
