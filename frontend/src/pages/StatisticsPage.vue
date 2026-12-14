<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import diaperIcon from '../assets/placeholders/status-diaper.webp'
import feedIcon from '../assets/placeholders/status-feeding.webp'
import sleepIcon from '../assets/placeholders/status-sleep.webp'
import weightIcon from '../assets/placeholders/status-weight.webp'
import AppHeader from '../components/common/AppHeader.vue'
import DateTimePicker from '../components/common/DateTimePicker.vue'
import MetricChart from '../components/charts/MetricChart.vue'
import { fetchRange } from '../services/statisticsService.js'
import { useRecordStore } from '../stores/recordStore.js'
import { chartLabel, formatClockFromMinutes, formatOneDecimal, formatRoundedCount } from '../utils/calculationUtils.js'
import { diffDays, formatDottedDate, formatDuration, rangeFromPreset, seoulToday } from '../utils/dateUtils.js'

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

function mlText(value) {
  return `${formatOneDecimal(value || 0) ?? '0'}ml`
}

const feedingPoints = computed(() => (report.value?.days || [])
  .filter((day) => day.feedingAmountMl != null)
  .map((day) => ({
    label: chartLabel(day.date),
    date: day.date,
    value: day.feedingAmountMl,
    formulaText: mlText(day.formulaAmountMl),
    breastText: day.breastAmountMl > 0 ? mlText(day.breastAmountMl) : formatDuration(day.breastMinutes || 0),
  })))
const sleepPoints = computed(() => (report.value?.days || [])
  .filter((day) => day.sleepMinutes != null)
  .map((day) => ({
    label: chartLabel(day.date),
    date: day.date,
    value: Math.round(day.sleepMinutes / 6) / 10,
    sleepText: formatClockFromMinutes(day.sleepMinutes),
  })))
const diaperSeries = computed(() => {
  const days = report.value?.days || []
  const pointsFor = (key) => days
    .filter((day) => day[key] != null)
    .map((day) => ({
      label: chartLabel(day.date),
      date: day.date,
      value: day[key],
      urineText: day.urineCount != null ? `${day.urineCount}회` : '없음',
      stoolText: day.stoolCount != null ? `${day.stoolCount}회` : '없음',
    }))
  return [
    { label: '소변', color: '#3b82f6', points: pointsFor('urineCount') },
    { label: '대변', color: '#c08457', points: pointsFor('stoolCount') },
  ]
})
const weightPoints = computed(() => (report.value?.weights || [])
  .filter((item) => !item.birth && item.kg != null)
  .map((item) => ({
    label: chartLabel(item.date),
    date: item.date,
    time: item.time || '',
    value: item.kg,
    weightText: `${item.kg}kg`,
  })))

// 그래프에 찍을 기록이 없으면 0으로 채우지 않는다는 안내를 숨긴다.
const chartHasPoints = computed(() => {
  if (metric.value === 'diaper') return diaperSeries.value.some((line) => line.points.length)
  if (metric.value === 'sleep') return sleepPoints.value.length > 0
  if (metric.value === 'weight') return weightPoints.value.length > 0
  return feedingPoints.value.length > 0
})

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
  <main class="shell stats-page pinned-shell">
    <AppHeader title="통계" />
    <div class="tab-bar record-tabs" role="tablist" aria-label="통계 항목">
      <button v-for="item in metrics" :key="item.id" type="button" class="tab" role="tab" :aria-selected="metric === item.id" @click="metric = item.id">
        <img :src="item.icon" alt="" />
        {{ item.label }}
      </button>
    </div>
    <div class="pane-scroll">
    <div class="period-row section-gap">
      <button v-for="item in presets" :key="item.id" type="button" :aria-pressed="preset === item.id" @click="preset = item.id">{{ item.label }}</button>
    </div>
    <div v-if="preset === 'custom'" class="split section-gap stats-range">
      <DateTimePicker v-model:date="custom.startDate" date-only legend="시작일" />
      <DateTimePicker v-model:date="custom.endDate" date-only legend="종료일" />
    </div>
    <p v-if="error" class="error section-gap" role="alert">{{ error }}</p>
    <section class="card section-gap">
      <h2 class="chart-title">
        <img :src="activeMetric.icon" alt="" width="28" height="28" />
        {{ metric === 'weight' ? '체중 변화' : metric === 'feeding' ? `${activeMetric.label} 추이` : activeMetric.label }}
      </h2>
      <MetricChart v-if="metric === 'feeding'" :points="feedingPoints" kind="bar" unit="ml" color="#6aa7ff" label="하루 수유량" selectable>
        <template #detail="{ point }">
          <p class="chart-tip-date">{{ formatDottedDate(point.date) }}</p>
          <p>분유 {{ point.formulaText }}</p>
          <p>모유 {{ point.breastText }}</p>
        </template>
      </MetricChart>
      <MetricChart v-else-if="metric === 'sleep'" :points="sleepPoints" kind="bar" unit="시간" color="#7c5cff" label="하루 수면 시간" selectable>
        <template #detail="{ point }">
          <p class="chart-tip-date">{{ formatDottedDate(point.date) }}</p>
          <p>수면 {{ point.sleepText }}</p>
        </template>
      </MetricChart>
      <MetricChart v-else-if="metric === 'diaper'" kind="line" unit="회" label="소변과 대변 횟수" :series="diaperSeries" selectable>
        <template #detail="{ point }">
          <p class="chart-tip-date">{{ formatDottedDate(point.date) }}</p>
          <p>소변 {{ point.urineText }}</p>
          <p>대변 {{ point.stoolText }}</p>
        </template>
      </MetricChart>
      <MetricChart v-else :points="weightPoints" kind="bar" unit="kg" color="#5b35c8" label="체중" selectable>
        <template #detail="{ point }">
          <p class="chart-tip-date">{{ formatDottedDate(point.date) }}</p>
          <p v-if="point.time">{{ point.time }}</p>
          <p>체중 {{ point.weightText }}</p>
        </template>
      </MetricChart>
      <p v-if="chartHasPoints" class="hint">기록이 없는 날은 0으로 채우지 않습니다.</p>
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
          <p><i class="ratio-dot ratio-dot-formula" aria-hidden="true"></i>분유 {{ donut.formula }}%</p>
          <p><i class="ratio-dot ratio-dot-breast" aria-hidden="true"></i>모유 {{ donut.breast }}%</p>
          <p class="hint">혼합 수유는 모유와 분유에 반씩 나눠 횟수로 계산합니다. 모유 섭취량은 추정하지 않습니다.</p>
        </div>
      </div>
      <p v-else class="hint chart-empty">수유 기록이 쌓이면 비율이 보여요.</p>
    </section>

    <section class="stat-grid">
      <article class="stat-tile"><span>하루 평균 수유량</span><strong>{{ formatOneDecimal(report?.summary.avgFeedingAmountMl) ?? '없음' }}<small v-if="report?.summary.avgFeedingAmountMl != null">ml</small></strong></article>
      <article class="stat-tile"><span>평균 수유 간격</span><strong>{{ formatClockFromMinutes(report?.summary.avgFeedingIntervalMinutes) }}</strong></article>
      <article class="stat-tile"><span>하루 평균 수면</span><strong>{{ formatClockFromMinutes(report?.summary.avgSleepMinutes) }}</strong></article>
      <article class="stat-tile"><span>소변 / 대변</span><strong>{{ formatRoundedCount(report?.summary.avgUrineCount) ?? '없음' }} / {{ formatRoundedCount(report?.summary.avgStoolCount) ?? '없음' }}</strong></article>
    </section>
    </div>
  </main>
</template>
