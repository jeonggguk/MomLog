<script setup>
import { computed, onUnmounted, reactive, ref, watch } from 'vue'
import sleepArt from '../../assets/placeholders/quick-sleep.webp'
import sleepStart from '../../assets/placeholders/choice-sleep-start.webp'
import sleepEnd from '../../assets/placeholders/choice-sleep-end.webp'
import sleepClock from '../../assets/placeholders/choice-sleep-clock.webp'
import DateTimePicker from '../common/DateTimePicker.vue'
import FormIntro from './FormIntro.vue'
import { loadDraft, saveDraft } from '../../utils/draftStorage.js'
import { formatDuration, seoulToday, seoulTime } from '../../utils/dateUtils.js'

const props = defineProps({
  initial: { type: Object, default: null },
  ongoing: { type: Object, default: null },
  saving: { type: Boolean, default: false },
})
const emit = defineEmits(['submit', 'dirty'])

const manual = ref(Boolean(props.initial))
const nowTick = ref(Date.now())
const timer = window.setInterval(() => {
  nowTick.value = Date.now()
}, 1000)
onUnmounted(() => window.clearInterval(timer))

const draft = !props.initial && !props.ongoing ? loadDraft('sleep') : null
const form = reactive({
  startDate: props.initial?.data.startDate || props.ongoing?.data.startDate || seoulToday(),
  startTime: (props.initial?.data.startTime || props.ongoing?.data.startTime || seoulTime()).slice(0, 5),
  endDate: props.initial?.data.endDate || seoulToday(),
  endTime: (props.initial?.data.endTime || '').slice(0, 5),
  memo: props.initial?.memo || props.ongoing?.memo || draft?.memo || '',
})

watch(form, () => {
  emit('dirty', true)
  if (!props.initial && !props.ongoing) saveDraft('sleep', { memo: form.memo })
}, { deep: true })

const startedAtLabel = computed(() => {
  const data = props.ongoing?.data
  if (!data?.startTime) return ''
  const time = String(data.startTime).slice(0, 5)
  // 오늘이 아닌 수면은 날짜를 붙여 언제 잠들었는지 구분한다.
  if (data.startDate && data.startDate !== seoulToday()) {
    const [, month, day] = data.startDate.split('-')
    return `${Number(month)}.${Number(day)} ${time} 시작`
  }
  return `${time} 시작`
})

const elapsed = computed(() => {
  if (!props.ongoing) return null
  const start = new Date(`${props.ongoing.data.startDate}T${props.ongoing.data.startTime}+09:00`).getTime()
  return Math.max(1, Math.round((nowTick.value - start) / 60000))
})

const shownDuration = computed(() => {
  if (props.ongoing && !props.initial) return clockLabel(elapsed.value)
  if (form.endTime) {
    const start = new Date(`${form.startDate}T${form.startTime}:00+09:00`).getTime()
    const end = new Date(`${form.endDate}T${form.endTime}:00+09:00`).getTime()
    if (!Number.isNaN(start) && !Number.isNaN(end) && end >= start) {
      return clockLabel(Math.round((end - start) / 60000))
    }
  }
  return '0시간 0분'
})

function clockLabel(minutes) {
  const rounded = Math.max(0, Math.round(minutes || 0))
  const hours = Math.floor(rounded / 60)
  const mins = rounded % 60
  return `${hours}시간 ${mins}분`
}

function emitSleep(status) {
  const ended = status === 'ended'
  emit('submit', {
    date: form.startDate,
    time: form.startTime,
    type: 'sleep',
    memo: form.memo,
    fileDate: props.initial?.fileDate || props.ongoing?.fileDate,
    recordId: props.initial?.id || props.ongoing?.id,
    data: {
      status,
      startDate: form.startDate,
      startTime: form.startTime,
      endDate: ended ? form.endDate : null,
      endTime: ended ? form.endTime : null,
    },
  })
}

function startNow() {
  form.startDate = seoulToday()
  form.startTime = seoulTime()
  emitSleep('ongoing')
}

function endNow() {
  form.endDate = seoulToday()
  form.endTime = seoulTime()
  emitSleep('ended')
}

function saveManual() {
  emitSleep(form.endTime ? 'ended' : 'ongoing')
}
</script>

<template>
  <form class="form-card" @submit.prevent="saveManual">
    <FormIntro title="수면 기록" subtitle="수면한 시간을 기록해 주세요" :image="sleepArt" />
    <div class="stack">
      <p v-if="ongoing && !initial" class="banner" role="status">
        지금 자는 중이에요. {{ formatDuration(elapsed) }}째입니다. 새로 재우는 기록은 깬 뒤에 남길 수 있어요.
      </p>
      <div v-if="!initial" class="sleep-actions">
        <button class="sleep-action" type="button" :disabled="saving || Boolean(ongoing)" @click="startNow">
          <img class="sleep-action-icon" :src="sleepStart" alt="" />
          <strong>수면 시작</strong>
          <small v-if="ongoing" class="sleep-started-at">{{ startedAtLabel }}</small>
          <small v-else>잠들었나요?</small>
        </button>
        <button class="sleep-action" type="button" :disabled="saving || !ongoing" @click="endNow">
          <img class="sleep-action-icon" :src="sleepEnd" alt="" />
          <strong>수면 종료</strong>
          <small>깨어났나요?</small>
        </button>
      </div>
      <div class="sleep-total" aria-live="polite">
        <span class="sleep-total-icon" aria-hidden="true"><img :src="sleepClock" alt="" /></span>
        <div>
          <p>수면 시간</p>
          <small>자동 계산됩니다</small>
        </div>
        <strong>{{ shownDuration }}</strong>
      </div>
      <button v-if="!initial" class="ghost" type="button" @click="manual = !manual">
        {{ manual ? '직접 입력 닫기' : '지난 수면 직접 입력' }}
      </button>
      <template v-if="manual || initial">
        <DateTimePicker v-model:date="form.startDate" v-model:time="form.startTime" legend="잠든 시간" />
        <DateTimePicker v-model:date="form.endDate" v-model:time="form.endTime" legend="깬 시간" />
      </template>
      <label class="field">
        <span class="field-label">메모 (선택사항)</span>
        <textarea v-model="form.memo" maxlength="300" placeholder="수면 중 특이사항을 입력해 주세요."></textarea>
      </label>
      <button v-if="manual || initial" class="primary" type="submit" :disabled="saving">
        <span aria-hidden="true">✓</span>
        {{ saving ? '저장 중' : '기록 저장' }}
      </button>
    </div>
  </form>
</template>
