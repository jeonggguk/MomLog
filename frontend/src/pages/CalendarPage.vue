<script setup>
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import calendarIcon from '../assets/icons/tab-calendar.svg?raw'
import scheduleIcon from '../assets/icons/tab-schedule.svg?raw'
import timelineIcon from '../assets/icons/tab-timeline.svg?raw'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import DaySchedule from '../components/calendar/DaySchedule.vue'
import AppHeader from '../components/common/AppHeader.vue'
import { fetchDay } from '../services/recordService.js'
import { fetchCalendar } from '../services/statisticsService.js'
import RecentRecords from '../components/dashboard/RecentRecords.vue'
import { displayTime } from '../utils/recordUtils.js'
import { useRecordStore } from '../stores/recordStore.js'
import { addDays, formatDuration, formatKoreanDate, monthLabel, seoulParts, shiftMonth, weekdayIndex } from '../utils/dateUtils.js'

const viewTabs = [
  { id: 'schedule', label: '일과표', icon: scheduleIcon },
  { id: 'calendar', label: '달력', icon: calendarIcon },
  { id: 'timeline', label: '타임라인', icon: timelineIcon },
]
const records = useRecordStore()
const today = seoulParts().date
const tab = ref('schedule')
const cursor = ref({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) })
const selected = ref(today)
const marks = ref([])
const dayBundle = ref(null)
const error = ref('')
let stop = () => {}
let dayToken = 0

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
const scheduleHeading = computed(() => formatKoreanDate(selected.value))
const timelineRecords = computed(() => {
  const bundle = dayBundle.value
  if (!bundle) return []
  return [...bundle.records, ...bundle.carryoverSleep]
    .sort((a, b) => displayTime(a, selected.value).localeCompare(displayTime(b, selected.value)))
})

async function load(silent = false) {
  try {
    const data = await fetchCalendar(cursor.value.year, cursor.value.month)
    marks.value = data.days
    error.value = ''
  } catch (err) {
    if (!silent) error.value = err.message
  }
}

async function loadDay(silent = false) {
  const token = ++dayToken
  const date = selected.value
  try {
    const day = records.tagDay(await fetchDay(date))
    if (token !== dayToken) return
    dayBundle.value = day
    error.value = ''
  } catch (err) {
    if (token === dayToken && !silent) error.value = err.message
  }
}

function move(amount) {
  cursor.value = shiftMonth(cursor.value.year, cursor.value.month, amount)
}

function shiftDay(amount) {
  selected.value = addDays(selected.value, amount)
  const [year, month] = selected.value.split('-').map(Number)
  if (year !== cursor.value.year || month !== cursor.value.month) {
    cursor.value = { year, month }
  }
}

watch(cursor, () => load(), { deep: true })
watch(selected, () => loadDay())
onMounted(async () => {
  await Promise.all([load(), loadDay()])
  stop = records.onRefresh(() => {
    load(true)
    loadDay(true)
  })
})
onUnmounted(() => stop())
</script>

<template>
  <main class="shell pinned-shell">
    <AppHeader title="일과표" />
    <div class="tab-bar record-tabs" role="tablist" aria-label="달력 보기">
      <button
        v-for="item in viewTabs"
        :key="item.id"
        type="button"
        class="tab"
        role="tab"
        :aria-selected="tab === item.id"
        @click="tab = item.id"
      >
        <span class="tab-glyph" aria-hidden="true" v-html="item.icon"></span>
        {{ item.label }}
      </button>
    </div>
    <div v-if="tab === 'schedule' || tab === 'timeline'" class="date-switch schedule-switch timeline-date">
      <button type="button" class="icon-btn" aria-label="이전 날" @click="shiftDay(-1)"><ChevronLeft :size="20" aria-hidden="true" /></button>
      <strong>{{ scheduleHeading }}</strong>
      <button type="button" class="icon-btn" aria-label="다음 날" @click="shiftDay(1)"><ChevronRight :size="20" aria-hidden="true" /></button>
    </div>
    <div class="pane-scroll">
    <section v-if="tab === 'timeline'" class="card timeline-card" aria-label="선택한 날 기록">
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <RecentRecords :records="timelineRecords" :view-date="selected" />
    </section>
    <DaySchedule
      v-if="tab === 'schedule'"
      :date="selected"
      :records="dayBundle?.records || []"
      :carryover="dayBundle?.carryoverSleep || []"
    />
    <p v-if="tab === 'schedule' && error" class="error section-gap" role="alert">{{ error }}</p>
    <section v-if="tab === 'calendar'" class="card calendar-board">
      <div class="date-switch">
        <button type="button" class="icon-btn" aria-label="이전 달" @click="move(-1)"><ChevronLeft aria-hidden="true" /></button>
        <strong>{{ monthLabel(cursor.year, cursor.month) }}</strong>
        <button type="button" class="icon-btn" aria-label="다음 달" @click="move(1)"><ChevronRight aria-hidden="true" /></button>
      </div>
      <div class="calendar-grid" style="margin-top: 0.8rem">
        <span
          v-for="(name, index) in ['일', '월', '화', '수', '목', '금', '토']"
          :key="name"
          class="weekday"
          :class="{ 'is-sun': index === 0, 'is-sat': index === 6 }"
        >{{ name }}</span>
        <template v-for="(cell, index) in cells" :key="cell?.date || `blank-${index}`">
          <span v-if="!cell"></span>
          <button
            v-else
            type="button"
            class="day-btn"
            :class="{ 'is-sun': weekdayIndex(cell.date) === 0, 'is-sat': weekdayIndex(cell.date) === 6 }"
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
      <ul class="calendar-legend">
        <li><i class="dot-feeding" aria-hidden="true"></i>수유</li>
        <li><i class="dot-diaper" aria-hidden="true"></i>배변</li>
        <li><i class="dot-sleep" aria-hidden="true"></i>수면</li>
        <li><i class="dot-health" aria-hidden="true"></i>체온·건강</li>
      </ul>
    </section>
    <section v-if="tab === 'calendar'" class="card section-gap calendar-summary" aria-label="선택한 날 요약">
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <ul v-if="selectedMark?.summary" class="day-summary">
        <li>
          <i class="dot-feeding" aria-hidden="true"></i>
          <strong>수유</strong>
          <span>{{ selectedMark.summary.feedingAmountMl || 0 }}ml {{ selectedMark.summary.feedingCount || 0 }}회</span>
        </li>
        <li>
          <i class="dot-diaper" aria-hidden="true"></i>
          <strong>소변</strong>
          <span>{{ selectedMark.summary.urineCount || 0 }}회</span>
        </li>
        <li>
          <i class="dot-diaper" aria-hidden="true"></i>
          <strong>대변</strong>
          <span>{{ selectedMark.summary.stoolCount || 0 }}회</span>
        </li>
        <li>
          <i class="dot-sleep" aria-hidden="true"></i>
          <strong>수면</strong>
          <span>{{ formatDuration(selectedMark.summary.sleepMinutes || 0) }}</span>
        </li>
      </ul>
      <p v-else class="empty">선택한 날에는 기록이 없어요.</p>
      <router-link class="primary" style="display: grid; place-items: center; text-decoration: none; margin-top: 0.8rem" :to="{ name: 'daily', params: { date: selected } }">
        이 날 기록 보기
      </router-link>
    </section>
    </div>
  </main>
</template>
