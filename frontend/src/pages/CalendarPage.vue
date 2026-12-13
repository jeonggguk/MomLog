<script setup>
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import AppHeader from '../components/common/AppHeader.vue'
import { fetchCalendar } from '../services/statisticsService.js'
import { useRecordStore } from '../stores/recordStore.js'
import { formatDuration, formatShortDate, monthLabel, seoulParts, shiftMonth, weekdayIndex } from '../utils/dateUtils.js'

const records = useRecordStore()
const today = seoulParts().date
const cursor = ref({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) })
const selected = ref(today)
const marks = ref([])
const error = ref('')
let stop = () => {}

const markMap = computed(() => new Map(marks.value.map((day) => [day.date, day])))
const cells = computed(() => {
  const month = String(cursor.value.month).padStart(2, '0')
  const first = `${cursor.value.year}-${month}-01`
  const count = new Date(Date.UTC(cursor.value.year, cursor.value.month, 0)).getUTCDate()
  const blanks = Array.from({ length: weekdayIndex(first) }, () => null)
  const days = Array.from({ length: count }, (_, index) => {
    const date = `${cursor.value.year}-${month}-${String(index + 1).padStart(2, '0')}`
    return { date, day: index + 1, mark: markMap.value.get(date) }
  })
  return [...blanks, ...days]
})
const selectedMark = computed(() => markMap.value.get(selected.value))

async function load(silent = false) {
  try {
    const data = await fetchCalendar(cursor.value.year, cursor.value.month)
    marks.value = data.days
    error.value = ''
  } catch (err) {
    if (!silent) error.value = err.message
  }
}

function move(amount) {
  cursor.value = shiftMonth(cursor.value.year, cursor.value.month, amount)
}

watch(cursor, () => load(), { deep: true })
onMounted(async () => {
  await load()
  stop = records.onRefresh(() => load(true))
})
onUnmounted(() => stop())
</script>

<template>
  <main class="shell">
    <AppHeader title="기록 달력" />
    <section class="card">
      <div class="date-switch">
        <button type="button" class="icon-btn" aria-label="이전 달" @click="move(-1)"><ChevronLeft aria-hidden="true" /></button>
        <strong>{{ monthLabel(cursor.year, cursor.month) }}</strong>
        <button type="button" class="icon-btn" aria-label="다음 달" @click="move(1)"><ChevronRight aria-hidden="true" /></button>
      </div>
      <div class="calendar-grid" style="margin-top: 0.8rem">
        <span v-for="name in ['일', '월', '화', '수', '목', '금', '토']" :key="name" class="weekday">{{ name }}</span>
        <template v-for="(cell, index) in cells" :key="cell?.date || `blank-${index}`">
          <span v-if="!cell"></span>
          <button
            v-else
            type="button"
            class="day-btn"
            :aria-pressed="selected === cell.date"
            :aria-label="`${cell.day}일`"
            @click="selected = cell.date"
          >
            {{ cell.day }}
            <span class="dots" aria-hidden="true">
              <i v-for="marker in cell.mark?.markers || []" :key="marker" :class="`dot-${marker}`"></i>
            </span>
          </button>
        </template>
      </div>
      <p class="hint" style="margin-top: 0.7rem">주황 수유 · 파랑 배변 · 보라 수면 · 빨강 체온·건강</p>
    </section>
    <section class="card section-gap">
      <h2>{{ formatShortDate(selected) }} 요약</h2>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <template v-if="selectedMark?.summary">
        <p>수유 {{ selectedMark.summary.feedingAmountMl || 0 }}ml · {{ selectedMark.summary.feedingCount || 0 }}회</p>
        <p>소변 {{ selectedMark.summary.urineCount || 0 }}회 · 대변 {{ selectedMark.summary.stoolCount || 0 }}회</p>
        <p>수면 {{ formatDuration(selectedMark.summary.sleepMinutes || 0) }}</p>
      </template>
      <p v-else class="empty">선택한 날에는 기록이 없어요.</p>
      <router-link class="primary" style="display: grid; place-items: center; text-decoration: none; margin-top: 0.8rem" :to="{ name: 'daily', params: { date: selected } }">
        이 날 기록 보기
      </router-link>
    </section>
  </main>
</template>
