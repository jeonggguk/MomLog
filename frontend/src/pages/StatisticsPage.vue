<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import diaperIcon from '../assets/placeholders/status-diaper.webp'
import feedIcon from '../assets/placeholders/status-feeding.webp'
import sleepIcon from '../assets/placeholders/status-sleep.webp'
import weightIcon from '../assets/placeholders/status-weight.webp'
import AppHeader from '../components/common/AppHeader.vue'
import MetricChart from '../components/charts/MetricChart.vue'
import { fetchRange } from '../services/statisticsService.js'
import { useRecordStore } from '../stores/recordStore.js'
import { chartLabel, formatClockFromMinutes } from '../utils/calculationUtils.js'
import { diffDays, rangeFromPreset, seoulToday } from '../utils/dateUtils.js'

const records = useRecordStore()
const metric = ref('feeding')
const preset = ref('7d')
const custom = ref({ startDate: rangeFromPreset('7d').startDate, endDate: seoulToday() })
const report = ref(null)
const error = ref('')
let stop = () => {}

const metrics = [
  { id: 'feeding', label: '수유량', icon: feedIcon },
  { id: 'sleep', label: '수면시간', icon: sleepIcon },
  { id: 'diaper', label: '배변횟수', icon: diaperIcon },
  { id: 'weight', label: '체중', icon: weightIcon },
]
const presets = [
  { id: '7d', label: '최근 7일' },
  { id: '30d', label: '최근 30일' },
  { id: '90d', label: '최근 3개월' },
  { id: 'custom', label: '직접 선택' },
]

const activeRange = computed(() => {
  if (preset.value === 'custom') return custom.value
  return rangeFromPreset(preset.value)
})
const activeMetric = computed(() => metrics.find((item) => item.id === metric.value))

const feedingPoints = computed(() => (report.value?.days || [])
  .filter((day) => day.feedingAmountMl != null)
  .map((day) => ({ label: chartLabel(day.date), value: day.feedingAmountMl })))
const sleepPoints = computed(() => (report.value?.days || [])
  .filter((day) => day.sleepMinutes != null)
  .map((day) => ({ label: chartLabel(day.date), value: Math.round(day.sleepMinutes / 6) / 10 })))
const urinePoints = computed(() => (report.value?.days || [])
  .filter((day) => day.urineCount != null)
  .map((day) => ({ label: chartLabel(day.date), value: day.urineCount })))
const stoolPoints = computed(() => (report.value?.days || [])
  .filter((day) => day.stoolCount != null)
  .map((day) => ({ label: chartLabel(day.date), value: day.stoolCount })))
const weightPoints = computed(() => (report.value?.weights || [])
  .filter((item) => !item.birth)
  .map((item) => ({ label: chartLabel(item.date), value: item.kg })))

const donut = computed(() => {
  const breast = report.value?.summary.breastPercent
  const formula = report.value?.summary.formulaPercent
  if (breast == null || formula == null) return null
  const radius = 42
  const length = 2 * Math.PI * radius
  return { breast, formula, length, dash: (formula / 100) * length }
})

async function load(silent = false) {
  const range = activeRange.value
  if (!range.startDate || !range.endDate || diffDays(range.startDate, range.endDate) < 0 || diffDays(range.startDate, range.endDate) > 100) {
    error.value = '기간은 시작일부터 종료일까지 100일 이내로 선택해 주세요.'
    return
  }
  try {
    report.value = await fetchRange(range.startDate, range.endDate)
    error.value = ''
  } catch (err) {
    if (!silent) error.value = err.message
  }
}

watch([preset, custom], () => load(), { deep: true })
onMounted(async () => {
  await load()
  stop = records.onRefresh(() => load(true))
})
onUnmounted(() => stop())
</script>

<template>
  <main class="shell stats-page">
    <AppHeader title="상세 통계" />
    <div class="tab-bar" role="tablist" aria-label="통계 항목">
      <button v-for="item in metrics" :key="item.id" type="button" class="tab" role="tab" :aria-selected="metric === item.id" @click="metric = item.id">
        {{ item.label }}
      </button>
    </div>
    <div class="period-row section-gap">
      <button v-for="item in presets" :key="item.id" type="button" :aria-pressed="preset === item.id" @click="preset = item.id">{{ item.label }}</button>
    </div>
    <div v-if="preset === 'custom'" class="split section-gap">
      <label class="field"><span class="field-label">시작일</span><input v-model="custom.startDate" type="date" /></label>
      <label class="field"><span class="field-label">종료일</span><input v-model="custom.endDate" type="date" /></label>
    </div>
    <p v-if="error" class="error section-gap" role="alert">{{ error }}</p>
    <section class="card section-gap">
      <h2 class="chart-title">
        <img :src="activeMetric.icon" alt="" width="28" height="28" />
        {{ activeMetric.label }} 추이
      </h2>
      <MetricChart v-if="metric === 'feeding'" :points="feedingPoints" kind="bar" unit="ml" color="#6aa7ff" label="하루 수유량" />
      <MetricChart v-else-if="metric === 'sleep'" :points="sleepPoints" kind="line" unit="시간" color="#7c5cff" label="하루 수면 시간" />
      <div v-else-if="metric === 'diaper'" class="stack">
        <MetricChart :points="urinePoints" kind="bar" unit="회" color="#3b82f6" label="소변 횟수" />
        <MetricChart :points="stoolPoints" kind="bar" unit="회" color="#c08457" label="대변 횟수" />
      </div>
      <MetricChart v-else :points="weightPoints" kind="line" unit="kg" color="#5b35c8" label="체중" />
      <p class="hint">기록이 없는 날은 0으로 채우지 않습니다.</p>
    </section>

    <section v-if="metric === 'feeding'" class="card section-gap">
      <h2>수유 비율</h2>
      <div v-if="donut" class="ratio-body">
        <svg viewBox="0 0 120 120" role="img" :aria-label="`분유 ${donut.formula}퍼센트, 모유 ${donut.breast}퍼센트`">
          <circle cx="60" cy="60" r="42" fill="none" stroke="#efe8ff" stroke-width="16" />
          <circle cx="60" cy="60" r="42" fill="none" stroke="#7c5cff" stroke-width="16" :stroke-dasharray="`${donut.dash} ${donut.length - donut.dash}`" stroke-linecap="round" transform="rotate(-90 60 60)" />
          <text x="60" y="64" text-anchor="middle" font-size="16" font-weight="700" fill="currentColor">{{ donut.formula }}%</text>
        </svg>
        <div class="ratio-copy">
          <p>🍼 분유 {{ donut.formula }}%</p>
          <p>🤱 모유 {{ donut.breast }}%</p>
          <p class="hint">혼합 수유는 모유와 분유에 반씩 나눠 횟수로 계산합니다. 모유 섭취량은 추정하지 않습니다.</p>
        </div>
      </div>
      <p v-else class="empty">수유 기록이 쌓이면 비율이 보여요.</p>
    </section>

    <section class="stat-grid">
      <article class="stat-tile"><span>하루 평균 수유량</span><strong>{{ report?.summary.avgFeedingAmountMl ?? '없음' }}<small v-if="report?.summary.avgFeedingAmountMl != null">ml</small></strong></article>
      <article class="stat-tile"><span>평균 수유 간격</span><strong>{{ formatClockFromMinutes(report?.summary.avgFeedingIntervalMinutes) }}</strong></article>
      <article class="stat-tile"><span>하루 평균 수면</span><strong>{{ formatClockFromMinutes(report?.summary.avgSleepMinutes) }}</strong></article>
      <article class="stat-tile"><span>소변 / 대변</span><strong>{{ report?.summary.avgUrineCount ?? '없음' }} / {{ report?.summary.avgStoolCount ?? '없음' }}</strong></article>
    </section>
  </main>
</template>
