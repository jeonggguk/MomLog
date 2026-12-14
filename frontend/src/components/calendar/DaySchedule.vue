<script setup>
import { Lightbulb } from 'lucide-vue-next'
import { computed } from 'vue'
import cheerArt from '../../assets/placeholders/schedule-cheer.webp'
import breastIcon from '../../assets/placeholders/type-breast.webp'
import feedIcon from '../../assets/placeholders/quick-feeding.webp'
import formulaIcon from '../../assets/placeholders/type-formula.webp'
import memoIcon from '../../assets/placeholders/quick-memo.webp'
import mixedIcon from '../../assets/placeholders/type-mixed.webp'
import sleepIcon from '../../assets/placeholders/quick-sleep.webp'
import stoolIcon from '../../assets/placeholders/quick-stool.webp'
import urineIcon from '../../assets/placeholders/quick-urine.webp'
import { useBabyStore } from '../../stores/babyStore.js'
import { addDays, formatDuration, formatKoreanDate, seoulDateTime } from '../../utils/dateUtils.js'
import { summarizeDay } from '../../utils/statisticsCalc.js'

const baby = useBabyStore()
const babyName = computed(() => baby.profile?.name || '아기')

const props = defineProps({
  date: { type: String, required: true },
  records: { type: Array, default: () => [] },
  carryover: { type: Array, default: () => [] },
  filters: { type: Array, default: () => [] },
})
const emit = defineEmits(['update:filters'])
const CENTER = 180
const INNER = 40
const OUTER = 146
// 시계 그래프와 필터는 모유, 분유, 소변, 대변을 각각 칠한다.
const KINDS = [
  { id: 'breast', label: '모유', color: '#e8893a' },
  { id: 'formula', label: '분유', color: '#3aa6a0' },
  { id: 'urine', label: '소변', color: '#5b8def' },
  { id: 'stool', label: '대변', color: '#c4895a' },
  { id: 'sleep', label: '수면', color: '#8b6cf6' },
  { id: 'other', label: '기타', color: '#f08ab0' },
]
const MIXED_KIND = { id: 'mixed', label: '혼합', color: '#b06ad4' }
const KIND_COLOR = Object.fromEntries([...KINDS, MIXED_KIND].map((item) => [item.id, item.color]))
const ORDER = { sleep: 0, other: 1, stool: 2, urine: 3, formula: 4, mixed: 5, breast: 6 }
const FILTERS = [
  { id: 'all', label: '전체', kinds: null },
  { id: 'breast', label: '모유', kinds: ['breast'], icon: breastIcon },
  { id: 'formula', label: '분유', kinds: ['formula'], icon: formulaIcon },
  { id: 'mixed', label: '혼합', kinds: ['mixed'], icon: mixedIcon },
  { id: 'urine', label: '소변', kinds: ['urine'], icon: urineIcon },
  { id: 'stool', label: '대변', kinds: ['stool'], icon: stoolIcon },
  { id: 'sleep', label: '수면', kinds: ['sleep'], icon: sleepIcon },
  { id: 'other', label: '기타', kinds: ['other'], icon: memoIcon },
]

// 비어 있으면 전체. 종류를 여러 개 켜면 그 기록만 겹쳐 보여 준다.
const selectedKinds = computed(() => {
  if (!props.filters.length) return null
  const ids = new Set(props.filters)
  return FILTERS.filter((item) => ids.has(item.id)).flatMap((item) => item.kinds)
})

function isOn(id) {
  if (id === 'all') return props.filters.length === 0
  return props.filters.includes(id)
}

function toggleFilter(id) {
  if (id === 'all') {
    emit('update:filters', [])
    return
  }
  const next = new Set(props.filters)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  emit('update:filters', [...next])
}

const heading = computed(() => formatKoreanDate(props.date))
const dayLabel = computed(() => `${Number(props.date.slice(8, 10))}일`)
const summary = computed(() => summarizeDay(props.date, props.records, props.carryover, new Date()) || {
  feedingAmountMl: 0,
  feedingCount: 0,
  sleepMinutes: 0,
  stoolCount: 0,
  urineCount: 0,
})
const stats = computed(() => [
  { label: '수유량', kind: 'feeding', value: `${summary.value.feedingAmountMl || 0} ml`, detail: `(${summary.value.feedingCount || 0}회)`, icon: feedIcon, tone: 'tone-feed' },
  { label: '수면 시간', kind: 'sleep', value: formatDuration(summary.value.sleepMinutes || 0), detail: '', icon: sleepIcon, tone: 'tone-sleep' },
  { label: '대변 횟수', kind: 'stool', value: `${summary.value.stoolCount || 0}회`, detail: '', icon: stoolIcon, tone: 'tone-stool' },
  { label: '소변 횟수', kind: 'urine', value: `${summary.value.urineCount || 0}회`, detail: '', icon: urineIcon, tone: 'tone-urine' },
])
const feedings = computed(() => props.records.filter((record) => record.type === 'feeding'))
const filteredStats = computed(() => {
  const rows = (type) => feedings.value.filter((record) => record.data?.feedingType === type)
  const breast = rows('breast')
  const formula = rows('formula')
  const mixed = rows('mixed')
  const minutes = breast.reduce((sum, record) => sum + (Number(record.data?.duration) || 0), 0)
  const formulaMl = formula.reduce((sum, record) => sum + (Number(record.data?.amount) || 0), 0)
  const mixedMl = mixed.reduce((sum, record) => sum + (Number(record.data?.amount) || 0), 0)
  return [
    { id: 'breast', label: '모유', value: `${breast.length}회`, detail: minutes ? formatDuration(minutes) : '', icon: breastIcon, tone: 'tone-feed' },
    { id: 'formula', label: '분유량', value: `${formulaMl} ml`, detail: `(${formula.length}회)`, icon: formulaIcon, tone: 'tone-feed' },
    { id: 'mixed', label: '혼합', value: `${mixedMl} ml`, detail: `(${mixed.length}회)`, icon: mixedIcon, tone: 'tone-feed' },
    { id: 'urine', label: '소변 횟수', value: `${summary.value.urineCount || 0}회`, detail: '', icon: urineIcon, tone: 'tone-urine' },
    { id: 'stool', label: '대변 횟수', value: `${summary.value.stoolCount || 0}회`, detail: '', icon: stoolIcon, tone: 'tone-stool' },
    { id: 'sleep', label: '수면 시간', value: formatDuration(summary.value.sleepMinutes || 0), detail: '', icon: sleepIcon, tone: 'tone-sleep' },
  ]
})
const visibleStats = computed(() => {
  if (!props.filters.length) return stats.value
  const ids = new Set(props.filters)
  return filteredStats.value.filter((item) => ids.has(item.id))
})
const wedges = computed(() => props.records.concat(props.carryover).flatMap((record) => (
  spansOf(record, props.date).map((span, index) => {
    const kind = kindOf(record)
    return {
      key: `${record.fileDate || ''}-${record.id}-${index}`,
      kind,
      color: KIND_COLOR[kind],
      d: arcPath(span.startMin, span.endMin),
    }
  })
)).sort((left, right) => ORDER[left.kind] - ORDER[right.kind]))

const visibleKinds = computed(() => {
  const kinds = selectedKinds.value
  const base = kinds ? KINDS.filter((item) => kinds.includes(item.id)) : KINDS
  const showMixed = wedges.value.some((item) => item.kind === 'mixed') && (!kinds || kinds.includes('mixed'))
  if (!showMixed) return base
  const next = [...base]
  const at = next.findIndex((item) => item.id === 'formula')
  next.splice(at + 1, 0, MIXED_KIND)
  return next
})

const hours = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22].map((hour) => ({
  hour,
  ...point(164, hour * 60),
}))

const visibleWedges = computed(() => {
  const kinds = selectedKinds.value
  if (!kinds) return wedges.value
  return wedges.value.filter((item) => kinds.includes(item.kind))
})

const clockLabel = computed(() => {
  const item = summary.value
  if (props.filters.length) {
    const labels = FILTERS.filter((entry) => props.filters.includes(entry.id)).map((entry) => entry.label)
    return `${heading.value} 일과. ${labels.join(', ')}만 표시`
  }
  return `${heading.value} 일과. 수유 ${item.feedingAmountMl || 0}밀리리터 ${item.feedingCount || 0}회, 수면 ${formatDuration(item.sleepMinutes || 0)}, 대변 ${item.stoolCount || 0}회, 소변 ${item.urineCount || 0}회`
})

function kindOf(record) {
  if (record.type === 'feeding') {
    if (record.data?.feedingType === 'formula') return 'formula'
    if (record.data?.feedingType === 'mixed') return 'mixed'
    return 'breast'
  }
  if (record.type === 'sleep') return 'sleep'
  if (record.type === 'diaper') return record.data?.diaperType === 'stool' ? 'stool' : 'urine'
  return 'other'
}

function minutesOf(time) {
  const match = /^(\d{2}):(\d{2})/.exec(String(time || ''))
  if (!match) return null
  return Number(match[1]) * 60 + Number(match[2])
}

// 한 시각 기록은 분이 너무 얇아 안 보이므로, 짧은 호로 그린다.
function spansOf(record, date) {
  if (record.type === 'sleep') return sleepSpans(record, date)
  const start = minutesOf(record.time)
  if (start == null) return []
  const duration = Number(record.data?.duration)
  if ((record.type === 'feeding' && record.data?.feedingType !== 'formula') || record.type === 'bath') {
    return withinDay(start, start + Math.max(12, Math.min(180, duration || 15)))
  }
  return withinDay(start - 8, start + 8)
}

function sleepSpans(record, date) {
  const start = seoulDateTime(record.data.startDate, record.data.startTime)
  const end = record.data.status === 'ended'
    ? seoulDateTime(record.data.endDate, record.data.endTime)
    : new Date()
  const dayStart = seoulDateTime(date, '00:00:00')
  const dayEnd = seoulDateTime(addDays(date, 1), '00:00:00')
  if (!start || !end || !dayStart || !dayEnd || end <= start) return []
  const from = Math.max(start.getTime(), dayStart.getTime())
  const to = Math.min(end.getTime(), dayEnd.getTime())
  if (to <= from) return []
  const startMin = (from - dayStart.getTime()) / 60000
  const endMin = (to - dayStart.getTime()) / 60000
  if (endMin - startMin < 8) return withinDay(startMin, startMin + 12)
  const clipped = Math.min(endMin, 1439.2)
  if (clipped - startMin > 700) {
    const mid = startMin + (clipped - startMin) / 2
    return [{ startMin, endMin: mid }, { startMin: mid, endMin: clipped }]
  }
  return [{ startMin, endMin: clipped }]
}

function withinDay(start, end) {
  const spans = []
  const push = (from, to) => {
    if (to - from >= 4) spans.push({ startMin: from, endMin: Math.min(to, 1439.2) })
  }
  if (start < 0) {
    push(1440 + start, 1439.2)
    start = 0
  }
  if (end > 1440) {
    push(0, end - 1440)
    end = 1440
  }
  push(Math.max(0, start), Math.min(1440, end))
  return spans
}

function point(radius, minutes) {
  const angle = (minutes / 1440) * Math.PI * 2 - Math.PI / 2
  return {
    x: CENTER + radius * Math.cos(angle),
    y: CENTER + radius * Math.sin(angle),
  }
}

function arcPath(startMin, endMin) {
  const span = endMin - startMin
  if (span <= 0) return ''
  const large = span > 720 ? 1 : 0
  const startOuter = point(OUTER, startMin)
  const endOuter = point(OUTER, endMin)
  const endInner = point(INNER, endMin)
  const startInner = point(INNER, startMin)
  return [
    `M ${startOuter.x} ${startOuter.y}`,
    `A ${OUTER} ${OUTER} 0 ${large} 1 ${endOuter.x} ${endOuter.y}`,
    `L ${endInner.x} ${endInner.y}`,
    `A ${INNER} ${INNER} 0 ${large} 0 ${startInner.x} ${startInner.y}`,
    'Z',
  ].join(' ')
}
</script>

<template>
  <section class="schedule-board" aria-label="하루 일과">
    <div class="schedule-filters" role="group" aria-label="일과 종류">
      <button
        v-for="item in FILTERS"
        :key="item.id"
        type="button"
        class="schedule-filter"
        :aria-pressed="isOn(item.id)"
        @click="toggleFilter(item.id)"
      >
        <img v-if="item.icon" :src="item.icon" alt="" width="18" height="18" />
        {{ item.label }}
      </button>
    </div>
    <div class="schedule-clock-wrap">
      <svg class="schedule-clock" viewBox="0 0 360 360" role="img" :aria-label="clockLabel">
        <circle cx="180" cy="180" r="146" fill="#f4f0fb" stroke="#e6def2" />
        <path v-for="wedge in visibleWedges" :key="wedge.key" :d="wedge.d" :fill="wedge.color" fill-opacity="0.92" />
        <circle cx="180" cy="180" r="48" fill="#fff" />
        <text x="180" y="172" text-anchor="middle" class="schedule-day-kicker">DAY</text>
        <text x="180" y="198" text-anchor="middle" class="schedule-day-num">{{ dayLabel }}</text>
        <text
          v-for="mark in hours"
          :key="mark.hour"
          :x="mark.x"
          :y="mark.y"
          text-anchor="middle"
          dominant-baseline="middle"
          class="schedule-hour"
        >
          {{ mark.hour }}
        </text>
      </svg>
    </div>
    <ul class="schedule-legend">
      <li v-for="item in visibleKinds" :key="item.id">
        <i :style="{ background: item.color }"></i>
        {{ item.label }}
      </li>
    </ul>
    <ul v-if="visibleStats.length" class="schedule-stats" :data-count="visibleStats.length">
      <li v-for="item in visibleStats" :key="item.label" class="schedule-stat" :class="item.tone">
        <img :src="item.icon" alt="" width="32" height="32" />
        <span>{{ item.label }}</span>
        <strong>{{ item.value }}</strong>
        <small v-if="item.detail">{{ item.detail }}</small>
      </li>
    </ul>
    <aside class="schedule-cheer">
      <span class="schedule-cheer-bulb" aria-hidden="true">
        <Lightbulb :size="18" />
      </span>
      <p>우리 {{ babyName }}의 건강한 하루에요 <span aria-hidden="true">♥</span></p>
      <!-- 오른쪽 그림. schedule-cheer.webp를 바꾸면 이 이미지가 교체된다. -->
      <img class="schedule-cheer-art" :src="cheerArt" alt="" />
    </aside>
  </section>
</template>
