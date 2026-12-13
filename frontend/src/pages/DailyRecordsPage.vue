<script setup>
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppHeader from '../components/common/AppHeader.vue'
import { fetchDay } from '../services/recordService.js'
import { fetchDaily } from '../services/statisticsService.js'
import { useRecordStore } from '../stores/recordStore.js'
import { addDays, formatDuration, formatShortDate, seoulToday } from '../utils/dateUtils.js'
import { displayTime, editLocation, recordGlyph, recordSummary, recordTitle } from '../utils/recordUtils.js'

const route = useRoute()
const router = useRouter()
const records = useRecordStore()
const bundle = ref(null)
const stats = ref(null)
const error = ref('')
let stop = () => {}

const date = computed(() => (typeof route.params.date === 'string' && route.params.date) || seoulToday())
const timeline = computed(() => {
  if (!bundle.value) return []
  return [...bundle.value.records, ...bundle.value.carryoverSleep]
    .sort((a, b) => displayTime(a, date.value).localeCompare(displayTime(b, date.value)))
})

async function load(silent = false) {
  try {
    const [day, daily] = await Promise.all([fetchDay(date.value), fetchDaily(date.value)])
    bundle.value = records.tagDay(day)
    stats.value = daily
    error.value = ''
  } catch (err) {
    if (!silent) error.value = err.message
  }
}

function move(amount) {
  router.push({ name: 'daily', params: { date: addDays(date.value, amount) } })
}

async function removeRecord(record) {
  try {
    const removed = await records.remove(record)
    if (removed) await load(true)
  } catch (err) {
    error.value = err.message
  }
}

watch(date, () => load())
onMounted(async () => {
  await load()
  stop = records.onRefresh(() => load(true))
})
onUnmounted(() => stop())
</script>

<template>
  <main class="shell">
    <AppHeader title="날짜별 기록" />
    <div class="card date-switch">
      <button type="button" class="icon-btn" aria-label="이전 날짜" @click="move(-1)"><ChevronLeft aria-hidden="true" /></button>
      <strong>{{ formatShortDate(date) }}</strong>
      <button type="button" class="icon-btn" aria-label="다음 날짜" @click="move(1)"><ChevronRight aria-hidden="true" /></button>
    </div>
    <div class="chips">
      <article class="chip"><span>수유량</span><strong>{{ stats?.feedingAmountMl || 0 }}ml</strong><small>수유 {{ stats?.feedingCount || 0 }}회</small></article>
      <article class="chip"><span>소변</span><strong>{{ stats?.urineCount || 0 }}회</strong></article>
      <article class="chip"><span>대변</span><strong>{{ stats?.stoolCount || 0 }}회</strong></article>
      <article class="chip"><span>수면</span><strong>{{ formatDuration(stats?.sleepMinutes || 0) }}</strong></article>
    </div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <section class="card" aria-labelledby="timeline-title">
      <h2 id="timeline-title">시간순 기록</h2>
      <ul v-if="timeline.length" class="record-list">
        <li v-for="record in timeline" :key="`${record.fileDate}-${record.id}`" class="record-row">
          <span class="glyph" aria-hidden="true">{{ recordGlyph(record) }}</span>
          <div>
            <strong>{{ displayTime(record, date) }} {{ recordTitle(record) }}</strong>
            <p>
              {{ recordSummary(record) }}
              <template v-if="record.memo"> · {{ record.memo }}</template>
            </p>
          </div>
          <div class="row-actions">
            <router-link class="icon-btn" :to="editLocation(record)" :aria-label="`${recordTitle(record)} 수정`">✏️</router-link>
            <button type="button" class="icon-btn" :aria-label="`${recordTitle(record)} 삭제`" @click="removeRecord(record)">🗑️</button>
          </div>
        </li>
      </ul>
      <p v-else class="empty">이 날짜에는 아직 기록이 없어요.</p>
    </section>
  </main>
</template>
