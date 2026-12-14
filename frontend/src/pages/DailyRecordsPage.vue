<script setup>
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import feedIcon from '../assets/placeholders/quick-feeding.webp'
import sleepIcon from '../assets/placeholders/quick-sleep.webp'
import stoolIcon from '../assets/placeholders/quick-stool.webp'
import urineIcon from '../assets/placeholders/quick-urine.webp'
import AppHeader from '../components/common/AppHeader.vue'
import RecordDetailIcon from '../components/common/RecordDetailIcon.vue'
import { fetchDay } from '../services/recordService.js'
import { fetchDaily } from '../services/statisticsService.js'
import { useRecordStore } from '../stores/recordStore.js'
import { addDays, formatDuration, formatKoreanDate, seoulToday } from '../utils/dateUtils.js'
import { displayTime, editLocation, recordGlyph, recordSummary, recordTitle } from '../utils/recordUtils.js'

const route = useRoute()
const router = useRouter()
const records = useRecordStore()
const bundle = ref(null)
const stats = ref(null)
const error = ref('')
let stop = () => {}

const date = computed(() => (typeof route.params.date === 'string' && route.params.date) || seoulToday())
const heading = computed(() => formatKoreanDate(date.value))
const summaryCards = computed(() => [
  { label: '수유량', value: `${stats.value?.feedingAmountMl || 0} ml`, detail: `(${stats.value?.feedingCount || 0}회)`, icon: feedIcon, tone: 'tone-feed' },
  { label: '수면 시간', value: formatDuration(stats.value?.sleepMinutes || 0), detail: '', icon: sleepIcon, tone: 'tone-sleep' },
  { label: '대변 횟수', value: `${stats.value?.stoolCount || 0}회`, detail: '', icon: stoolIcon, tone: 'tone-stool' },
  { label: '소변 횟수', value: `${stats.value?.urineCount || 0}회`, detail: '', icon: urineIcon, tone: 'tone-urine' },
])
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

watch(date, () => load())
onMounted(async () => {
  await load()
  stop = records.onRefresh(() => load(true))
})
onUnmounted(() => stop())
</script>

<template>
  <main class="shell pinned-shell">
    <AppHeader title="날짜별 기록" />
    <div class="date-switch schedule-switch daily-date">
      <button type="button" class="icon-btn" aria-label="이전 날" @click="move(-1)">
        <ChevronLeft :size="20" aria-hidden="true" />
      </button>
      <strong>{{ heading }}</strong>
      <button type="button" class="icon-btn" aria-label="다음 날" @click="move(1)">
        <ChevronRight :size="20" aria-hidden="true" />
      </button>
    </div>
    <div class="pane-scroll">
    <ul class="schedule-stats daily-summary">
      <li v-for="item in summaryCards" :key="item.label" class="schedule-stat" :class="item.tone">
        <img :src="item.icon" alt="" width="32" height="32" />
        <span>{{ item.label }}</span>
        <strong>{{ item.value }}</strong>
        <small v-if="item.detail">{{ item.detail }}</small>
      </li>
    </ul>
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
            <router-link class="icon-btn timeline-detail" :to="editLocation(record)" :aria-label="`${recordTitle(record)} 상세 보기`">
              <RecordDetailIcon />
            </router-link>
          </div>
        </li>
      </ul>
      <p v-else class="empty">이 날짜에는 아직 기록이 없어요.</p>
    </section>
    </div>
  </main>
</template>
