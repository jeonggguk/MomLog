<script setup>
import { computed, onUnmounted, reactive, ref, watch } from 'vue'
import DateTimePicker from '../common/DateTimePicker.vue'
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

const elapsed = computed(() => {
  if (!props.ongoing) return null
  const start = new Date(`${props.ongoing.data.startDate}T${props.ongoing.data.startTime}+09:00`).getTime()
  return Math.max(1, Math.round((nowTick.value - start) / 60000))
})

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
    <div class="form-card-head">
      <div>
        <h2>🌙 수면 기록</h2>
        <p class="subtle">잠든 시간과 깬 시간을 남겨 주세요</p>
      </div>
      <span class="form-art" aria-hidden="true">😴</span>
    </div>
    <div class="stack">
      <p v-if="ongoing && !initial" class="banner" role="status">
        지금 자는 중이에요. {{ formatDuration(elapsed) }}째입니다. 새로 재우는 기록은 깬 뒤에 남길 수 있어요.
      </p>
      <div v-if="!initial" class="split">
        <button class="ghost" type="button" :disabled="saving || Boolean(ongoing)" @click="startNow">수면 시작</button>
        <button class="primary" type="button" :disabled="saving || !ongoing" @click="endNow">수면 종료</button>
      </div>
      <p class="temp-readout" aria-live="polite">
        {{ ongoing && !initial ? formatDuration(elapsed) : '0시간 0분' }}
      </p>
      <p class="hint" style="text-align: center">시작과 종료 시간으로 수면 시간이 계산됩니다.</p>
      <button v-if="!initial" class="ghost" type="button" @click="manual = !manual">
        {{ manual ? '직접 입력 닫기' : '지난 수면 직접 입력' }}
      </button>
      <template v-if="manual || initial">
        <DateTimePicker v-model:date="form.startDate" v-model:time="form.startTime" legend="잠든 시간" />
        <DateTimePicker v-model:date="form.endDate" v-model:time="form.endTime" legend="깬 시간 (지금 재울 때는 비워 두세요)" />
      </template>
      <label class="field">
        <span class="field-label">메모 (선택)</span>
        <textarea v-model="form.memo" maxlength="300" placeholder="수면 중 특이사항을 입력해 주세요."></textarea>
      </label>
      <button v-if="manual || initial" class="primary" type="submit" :disabled="saving">
        {{ saving ? '저장 중' : '기록 저장' }}
      </button>
    </div>
  </form>
</template>
