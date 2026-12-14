<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from '../components/common/AppHeader.vue'
import MetricChart from '../components/charts/MetricChart.vue'
import WeightForm from '../components/records/WeightForm.vue'
import { toast } from '../composables/useFeedback.js'
import { fetchRange } from '../services/statisticsService.js'
import { useRecordStore } from '../stores/recordStore.js'
import { chartLabel, formatClockFromMinutes } from '../utils/calculationUtils.js'
import { rangeFromPreset, seoulToday } from '../utils/dateUtils.js'

const route = useRoute()
const records = useRecordStore()
const report = ref(null)
const error = ref('')
const saving = ref(false)
const formKey = ref(0)
let stop = () => {}
const today = seoulToday()

const weightPoints = computed(() => (report.value?.weights || []).map((item) => ({
  label: chartLabel(item.date),
  value: item.kg,
})))
const feedingPoints = computed(() => (report.value?.days || [])
  .filter((day) => day.feedingAmountMl != null)
  .map((day) => ({ label: chartLabel(day.date), value: day.feedingAmountMl })))
const editing = computed(() => {
  if (!route.query.id || route.query.id === 'birth') return null
  return (report.value?.weights || []).find((item) => item.id === route.query.id && item.date === route.query.date) || null
})

async function load(silent = false) {
  try {
    const range = rangeFromPreset('28d', today)
    report.value = await fetchRange(range.startDate, range.endDate)
    error.value = ''
  } catch (err) {
    if (!silent) error.value = err.message
  }
}

async function saveWeight(payload) {
  saving.value = true
  error.value = ''
  try {
    if (editing.value?.fileDate) await records.update(editing.value.fileDate, editing.value.id, payload)
    else await records.create(payload)
    toast(editing.value ? '체중을 수정했어요' : '체중을 기록했어요')
    formKey.value += 1
    await load(true)
  } catch (err) {
    error.value = err.message
  } finally {
    saving.value = false
  }
}

async function removeWeight(item) {
  try {
    const removed = await records.remove({ ...item, fileDate: item.fileDate, type: 'weight', data: { kg: item.kg } })
    if (removed) await load(true)
  } catch (err) {
    error.value = err.message
  }
}

onMounted(async () => {
  await load()
  stop = records.onRefresh(() => load(true))
})
onUnmounted(() => stop())
</script>

<template>
  <main class="shell">
    <AppHeader title="성장 및 통계" />
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <section class="card">
      <div class="row-between">
        <h2>체중 변화</h2>
        <span class="hint">최근 4주</span>
      </div>
      <MetricChart :points="weightPoints" kind="line" unit="kg" color="#5b35c8" label="체중 변화. 기록이 있는 날만 연결합니다." />
      <p class="hint">출생 체중과 직접 남긴 체중만 표시합니다.</p>
    </section>
    <section class="card section-gap">
      <div class="row-between">
        <h2>수유량 변화</h2>
        <span class="hint">최근 4주</span>
      </div>
      <MetricChart :points="feedingPoints" kind="bar" unit="ml" color="#6aa7ff" label="하루 수유량. 양을 남긴 날만 표시합니다." />
    </section>
    <section class="stat-grid">
      <article class="stat-tile"><span>평균 수유량</span><strong>{{ report?.summary.avgFeedingAmountMl ?? '없음' }}</strong><small>ml, 기록한 날</small></article>
      <article class="stat-tile"><span>평균 수유 간격</span><strong>{{ formatClockFromMinutes(report?.summary.avgFeedingIntervalMinutes) }}</strong></article>
      <article class="stat-tile"><span>평균 수면</span><strong>{{ formatClockFromMinutes(report?.summary.avgSleepMinutes) }}</strong></article>
      <article class="stat-tile"><span>소변 / 대변</span><strong>{{ report?.summary.avgUrineCount ?? 0 }} / {{ report?.summary.avgStoolCount ?? 0 }}</strong><small>기록한 날 평균</small></article>
    </section>
    <section class="card section-gap">
      <h2>{{ editing ? '체중 수정' : '체중 기록' }}</h2>
      <WeightForm :key="formKey + (editing?.id || '')" :initial="editing" :saving="saving" @submit="saveWeight" />
      <ul class="record-list">
        <li v-for="item in [...(report?.weights || [])].reverse()" :key="item.id + item.date" class="record-row">
          <span class="glyph" aria-hidden="true">⚖️</span>
          <div>
            <strong>{{ item.date }} {{ item.time }}</strong>
            <p>{{ item.kg }}kg <template v-if="item.birth">· 출생 체중</template></p>
          </div>
          <button v-if="!item.birth" type="button" class="icon-btn" :aria-label="`${item.date} 체중 삭제`" @click="removeWeight(item)">🗑️</button>
        </li>
      </ul>
    </section>
  </main>
</template>
