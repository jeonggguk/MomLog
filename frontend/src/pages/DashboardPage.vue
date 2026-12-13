<script setup>
import { CalendarDays, ChevronRight, Zap } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import babyArt from '../assets/placeholders/baby.webp'
import settingsIcon from '../assets/placeholders/settings.webp'
import diaperIcon from '../assets/placeholders/status-diaper.webp'
import feedIcon from '../assets/placeholders/status-feeding.webp'
import sleepIcon from '../assets/placeholders/status-sleep.webp'
import weightIcon from '../assets/placeholders/status-weight.webp'
import QuickRecordButtons from '../components/dashboard/QuickRecordButtons.vue'
import RecentRecords from '../components/dashboard/RecentRecords.vue'
import SummaryCard from '../components/dashboard/SummaryCard.vue'
import { fetchDaily } from '../services/statisticsService.js'
import { useBabyStore } from '../stores/babyStore.js'
import { useRecordStore } from '../stores/recordStore.js'
import { ageLabel, formatDuration, formatKoreanDate, seoulToday } from '../utils/dateUtils.js'
import { displayTime } from '../utils/recordUtils.js'

const baby = useBabyStore()
const records = useRecordStore()
const today = seoulToday()
const error = ref('')
let stop = () => {}

const stats = computed(() => records.todayStats || {})
const recent = computed(() => {
  const bundle = records.todayBundle
  if (!bundle) return []
  return [...bundle.records, ...bundle.carryoverSleep]
    .sort((a, b) => displayTime(b, today).localeCompare(displayTime(a, today)))
    .slice(0, 8)
})
const weightDetail = computed(() => {
  const weight = stats.value.latestWeight
  if (!weight?.date) return '체중 기록하기'
  const [, month, day] = weight.date.split('-')
  return `(${Number(month)}/${Number(day)} 측정)`
})
async function load(silent = false) {
  try {
    if (!baby.profile) await baby.load()
    await records.loadToday(today, fetchDaily, silent)
    error.value = ''
  } catch (err) {
    if (!silent) error.value = err.message
  }
}

async function removeRecord(record) {
  try {
    await records.remove(record)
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
  <main class="shell home-shell">
    <header class="home-hero">
      <!-- 대문 사진. 같은 경로의 baby.webp를 바꾸면 이 배너가 교체된다. -->
      <img class="home-banner" :src="baby.photoUrl || babyArt" alt="아기 사진" />
      <router-link class="home-settings" to="/settings" aria-label="설정">
        <!-- 임시 그림. assets/placeholders/settings.webp를 바꾸면 이 아이콘이 교체된다. -->
        <img :src="settingsIcon" alt="" width="20" height="20" />
      </router-link>
      <div class="home-copy">
        <div class="home-hearts" aria-hidden="true">
          <span></span>
          <span></span>
        </div>
        <h1>우리 {{ baby.profile?.name || '아기' }} <span aria-hidden="true">♥</span></h1>
        <p class="home-age">{{ ageLabel(baby.profile?.birthDate, today) }}</p>
        <p class="home-date">{{ formatKoreanDate(today) }}</p>
      </div>
    </header>

    <section class="home-panel" aria-label="오늘 기록">
      <section class="home-section" aria-labelledby="today-title">
        <div class="home-section-head">
          <h2 id="today-title"><CalendarDays :size="18" aria-hidden="true" /> 오늘의 현황</h2>
          <span v-if="recent.length || stats.ongoingSleep" class="badge"><i class="badge-dot" aria-hidden="true"></i>오늘 기록 중</span>
        </div>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <div class="summary-grid">
          <SummaryCard :icon="feedIcon" tone="tone-feed" label="오늘 총 수유량" :value="`${stats.feedingAmountMl || 0} ml`" :detail="`수유 ${stats.feedingCount || 0}회`" :to="{ name: 'daily', params: { date: today } }" />
          <SummaryCard :icon="diaperIcon" tone="tone-diaper" label="배변 기록" :value="`소변 ${stats.urineCount || 0}회`" :detail="`대변 ${stats.stoolCount || 0}회`" :to="{ name: 'daily', params: { date: today } }" />
          <SummaryCard :icon="sleepIcon" tone="tone-sleep" label="오늘 수면" :value="formatDuration(stats.sleepMinutes || 0)" detail="(누적)" :to="{ name: 'record', query: { tab: 'sleep' } }" />
          <SummaryCard :icon="weightIcon" tone="tone-weight" label="최근 체중" :value="stats.latestWeight ? `${stats.latestWeight.kg} kg` : '없음'" :detail="weightDetail" to="/growth" />
        </div>
        <p v-if="stats.ongoingSleep" class="banner home-sleep-banner">
          아기가 자는 중이에요.
          <router-link :to="{ name: 'record', query: { tab: 'sleep' } }">수면 종료하기</router-link>
        </p>
      </section>

      <section class="home-section home-panel-block" aria-labelledby="quick-title">
        <div class="home-section-head">
          <h2 id="quick-title"><Zap :size="18" aria-hidden="true" /> 빠른 기록하기</h2>
        </div>
        <QuickRecordButtons />
      </section>

      <section class="home-section home-panel-block" aria-labelledby="recent-title">
        <div class="home-section-head">
          <h2 id="recent-title"><Zap :size="18" aria-hidden="true" /> 최근 기록</h2>
          <router-link class="text-link home-more" :to="{ name: 'daily', params: { date: today } }">
            전체보기 <ChevronRight :size="16" aria-hidden="true" />
          </router-link>
        </div>
        <RecentRecords :records="recent" :view-date="today" @remove="removeRecord" />
      </section>
    </section>
  </main>
</template>
