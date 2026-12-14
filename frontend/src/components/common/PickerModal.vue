<script setup>
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { monthLabel, seoulParts, seoulTime, shiftMonth, weekdayIndex } from '../../utils/dateUtils.js'

const props = defineProps({
  open: { type: Boolean, default: false },
  mode: { type: String, default: 'date' },
  date: { type: String, default: '' },
  time: { type: String, default: '' },
  title: { type: String, default: '' },
})
const emit = defineEmits(['close', 'pick'])
const route = useRoute()
const router = useRouter()
const PICKER_HASH = '#picker'

const weekdays = ['일', '월', '화', '수', '목', '금', '토']
const hours = Array.from({ length: 24 }, (_, index) => String(index).padStart(2, '0'))
const minutes = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, '0'))
const cursor = ref({ year: 2026, month: 12 })
const draftDate = ref('')
const draftHour = ref('00')
const draftMinute = ref('00')
const panel = ref(null)
const hourList = ref(null)
const minuteList = ref(null)
let previous = null
let historyOpen = false

const heading = computed(() => props.title || (props.mode === 'time' ? '시간 선택' : '날짜 선택'))
const cells = computed(() => {
  const month = String(cursor.value.month).padStart(2, '0')
  const first = `${cursor.value.year}-${month}-01`
  const count = new Date(Date.UTC(cursor.value.year, cursor.value.month, 0)).getUTCDate()
  const blanks = Array.from({ length: weekdayIndex(first) }, () => null)
  const days = Array.from({ length: count }, (_, index) => {
    const date = `${cursor.value.year}-${month}-${String(index + 1).padStart(2, '0')}`
    return { date, day: index + 1 }
  })
  // 4주·5주·6주 달의 모달 높이를 같게 맞추려고 날짜 칸은 항상 6주다.
  const cells = [...blanks, ...days]
  while (cells.length < 42) cells.push(null)
  return cells
})

function move(amount) {
  cursor.value = shiftMonth(cursor.value.year, cursor.value.month, amount)
}

function chooseDate(date) {
  emit('pick', { date })
  emit('close')
}

function chooseTime() {
  emit('pick', { time: `${draftHour.value}:${draftMinute.value}` })
  emit('close')
}

function centerSelected(list) {
  const selected = list?.querySelector('[aria-selected="true"]')
  if (!list || !selected) return
  list.scrollTop = selected.offsetTop - list.clientHeight / 2 + selected.clientHeight / 2
}

function onKey(event) {
  if (!props.open) return
  if (event.key === 'Escape') {
    event.preventDefault()
    emit('close')
    return
  }
  if (event.key !== 'Tab' || !panel.value) return
  const items = [...panel.value.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
  if (!items.length) return
  const first = items[0]
  const last = items[items.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

function closeFromHistory() {
  historyOpen = false
  if (props.open) emit('close')
}

watch(() => route.hash, (hash) => {
  if (historyOpen && hash !== PICKER_HASH) closeFromHistory()
})

watch(() => props.open, async (open) => {
  if (!open) {
    if (previous instanceof HTMLElement) previous.focus()
    if (historyOpen && route.hash === PICKER_HASH) {
      historyOpen = false
      router.back()
    }
    return
  }
  // 뒤로 가면 화면이 아니라 이 모달만 닫히도록 방문 기록을 하나 쌓는다.
  if (route.hash !== PICKER_HASH) {
    historyOpen = true
    router.push({
      name: route.name,
      params: { ...route.params },
      query: { ...route.query },
      hash: PICKER_HASH,
    }).catch(() => {
      historyOpen = false
    })
  } else {
    historyOpen = true
  }
  previous = document.activeElement
  const date = /^\d{4}-\d{2}-\d{2}$/.test(props.date) ? props.date : seoulParts().date
  draftDate.value = date
  cursor.value = { year: Number(date.slice(0, 4)), month: Number(date.slice(5, 7)) }
  const match = /^(\d{2}):(\d{2})/.exec(props.time || seoulTime())
  draftHour.value = match?.[1] || '00'
  draftMinute.value = match?.[2] || '00'
  await nextTick()
  requestAnimationFrame(() => {
    centerSelected(hourList.value)
    centerSelected(minuteList.value)
    const selected = props.mode === 'time'
      ? hourList.value?.querySelector('[aria-selected="true"]')
      : panel.value?.querySelector('[aria-pressed="true"]')
    ;(selected || panel.value?.querySelector('button'))?.focus()
  })
})

onMounted(() => document.addEventListener('keydown', onKey))
onUnmounted(() => document.removeEventListener('keydown', onKey))
</script>

<template>
  <div v-if="open" class="modal-back" @click.self="emit('close')">
    <div
      ref="panel"
      class="modal picker-modal"
      role="dialog"
      aria-modal="true"
      :aria-label="heading"
    >
      <template v-if="mode === 'date'">
        <div class="date-switch">
          <button type="button" class="icon-btn" aria-label="이전 달" @click="move(-1)">
            <ChevronLeft :size="20" aria-hidden="true" />
          </button>
          <strong>{{ monthLabel(cursor.year, cursor.month) }}</strong>
          <button type="button" class="icon-btn" aria-label="다음 달" @click="move(1)">
            <ChevronRight :size="20" aria-hidden="true" />
          </button>
        </div>
        <div class="calendar-grid picker-calendar">
          <span
            v-for="(name, index) in weekdays"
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
              :aria-pressed="draftDate === cell.date"
              :aria-label="`${cursor.year}년 ${cursor.month}월 ${cell.day}일`"
              @click="chooseDate(cell.date)"
            >
              {{ cell.day }}
            </button>
          </template>
        </div>
      </template>
      <template v-else>
        <div class="time-columns">
          <div>
            <p class="time-caption">시</p>
            <div ref="hourList" class="time-column" role="listbox" aria-label="시">
              <button
                v-for="hour in hours"
                :key="hour"
                type="button"
                class="time-option"
                role="option"
                :aria-selected="draftHour === hour"
                @click="draftHour = hour"
              >
                {{ hour }}
              </button>
            </div>
          </div>
          <div>
            <p class="time-caption">분</p>
            <div ref="minuteList" class="time-column" role="listbox" aria-label="분">
              <button
                v-for="minute in minutes"
                :key="minute"
                type="button"
                class="time-option"
                role="option"
                :aria-selected="draftMinute === minute"
                @click="draftMinute = minute"
              >
                {{ minute }}
              </button>
            </div>
          </div>
        </div>
        <button type="button" class="primary picker-confirm" @click="chooseTime">선택</button>
      </template>
    </div>
  </div>
</template>
