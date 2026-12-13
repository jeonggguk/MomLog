<script setup>
import { Settings } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import QuickRecordButtons from '../components/dashboard/QuickRecordButtons.vue'
import RecentRecords from '../components/dashboard/RecentRecords.vue'
import SummaryCard from '../components/dashboard/SummaryCard.vue'
import { fetchDaily } from '../services/statisticsService.js'
import { useBabyStore } from '../stores/babyStore.js'
import { useRecordStore } from '../stores/recordStore.js'
import { hoursBetween } from '../utils/calculationUtils.js'
import { ageLabel, formatDuration, formatKoreanDate, formatShortDate, seoulToday } from '../utils/dateUtils.js'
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
const feedingGap = computed(() => hoursBetween(stats.value.lastFeedingAt))
const showFeedingReminder = computed(() => {
  const settings = baby.profile?.notifications
  if (!settings?.enabled || feedingGap.value == null) return false
  return feedingGap.value >= settings.feedingIntervalHours
})

async function load(silent = false) {
  try {
    if (!baby.profile) await baby.load()
    await records.loadToday(today, fetchDaily, silent)
    error.value = ''
    maybeNotify()
  } catch (err) {
    if (!silent) error.value = err.message
  }
}

function maybeNotify() {
  const settings = baby.profile?.notifications
  if (!settings?.enabled || !stats.value.lastFeedingAt || !showFeedingReminder.value) return
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
  const key = `babylog-notified:${stats.value.lastFeedingAt}`
  if (localStorage.getItem(key)) return
  new Notification('수유 시간을 확인해 주세요', {
    body: `마지막 수유 후 ${feedingGap.value}시간이 지났어요.`,
  })
  localStorage.setItem(key, '1')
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
  <main class="shell">
    <header class="hero">
      <div class="hero-top">
        <p class="brand">🍼 우리 아기</p>
        <router-link class="icon-btn" to="/settings" aria-label="설정">
          <Settings :size="22" aria-hidden="true" />
        </router-link>
      </div>
      <div class="profile-row">
        <div class="avatar">
          <img v-if="baby.photoUrl" :src="baby.photoUrl" alt="" />
          <svg v-else viewBox="0 0 80 80" aria-hidden="true">
            <rect width="80" height="80" fill="#fff4ea" />
            <circle cx="40" cy="34" r="16" fill="#ffd0b8" />
            <circle cx="34" cy="33" r="2" fill="#3d3458" />
            <circle cx="46" cy="33" r="2" fill="#3d3458" />
            <path d="M34 40c2.2 2 9.8 2 12 0" fill="none" stroke="#3d3458" stroke-width="1.8" stroke-linecap="round" />
          </svg>
        </div>
        <div>
          <h1>{{ baby.profile?.name || '아기 이름' }} ♥</h1>
          <p class="subtle">{{ ageLabel(baby.profile?.birthDate, today) }}</p>
          <p class="subtle">{{ formatKoreanDate(today) }}</p>
        </div>
      </div>
    </header>

    <section class="card overlap" aria-labelledby="today-title">
      <div class="row-between">
        <h2 id="today-title">오늘의 현황</h2>
        <span v-if="recent.length || stats.ongoingSleep" class="badge">오늘 기록 중</span>
      </div>
      <p v-if="!baby.profile?.birthDate" class="banner section-gap">
        출생일을 설정하면 생후 일수가 보여요.
        <router-link to="/settings">설정하기</router-link>
      </p>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <div class="summary-grid">
        <SummaryCard emoji="🍼" tone="tone-feed" label="오늘 총 수유량" :value="`${stats.feedingAmountMl || 0}ml`" :detail="`수유 ${stats.feedingCount || 0}회`" :to="{ name: 'daily', params: { date: today } }" />
        <SummaryCard emoji="🧷" tone="tone-diaper" label="배변 기록" :value="`소변 ${stats.urineCount || 0}회`" :detail="`대변 ${stats.stoolCount || 0}회`" :to="{ name: 'daily', params: { date: today } }" />
        <SummaryCard emoji="🌙" tone="tone-sleep" label="오늘 수면" :value="formatDuration(stats.sleepMinutes || 0)" detail="오늘 겹친 시간" :to="{ name: 'record', query: { tab: 'sleep' } }" />
        <SummaryCard emoji="⚖️" tone="tone-weight" label="최근 체중" :value="stats.latestWeight ? `${stats.latestWeight.kg}kg` : '없음'" :detail="stats.latestWeight ? formatShortDate(stats.latestWeight.date) : '체중 기록하기'" to="/growth" />
      </div>
    </section>

    <p v-if="stats.ongoingSleep" class="banner section-gap">
      아기가 자는 중이에요.
      <router-link :to="{ name: 'record', query: { tab: 'sleep' } }">수면 종료하기</router-link>
    </p>
    <p v-if="showFeedingReminder" class="banner section-gap">
      마지막 수유 후 {{ feedingGap }}시간이 지났어요.
      <router-link :to="{ name: 'record', query: { tab: 'feeding' } }">수유 기록</router-link>
    </p>

    <section class="card section-gap" aria-labelledby="quick-title">
      <h2 id="quick-title">✨ 빠른 기록하기</h2>
      <QuickRecordButtons />
    </section>

    <section class="card section-gap" aria-labelledby="recent-title">
      <div class="row-between">
        <h2 id="recent-title">최근 기록</h2>
        <router-link class="text-link" :to="{ name: 'daily', params: { date: today } }">전체보기</router-link>
      </div>
      <RecentRecords :records="recent" :view-date="today" @remove="removeRecord" />
    </section>
  </main>
</template>
