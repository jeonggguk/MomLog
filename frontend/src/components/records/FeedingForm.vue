<script setup>
import { CircleCheck, Clock } from 'lucide-vue-next'
import { computed, reactive, ref, watch } from 'vue'
import feedingArt from '../../assets/placeholders/quick-feeding.webp'
import breastIcon from '../../assets/placeholders/type-breast.webp'
import formulaIcon from '../../assets/placeholders/type-formula.webp'
import mixedIcon from '../../assets/placeholders/type-mixed.webp'
import sideBothIcon from '../../assets/placeholders/side-both.webp'
import sideLeftIcon from '../../assets/placeholders/side-left.webp'
import sideRightIcon from '../../assets/placeholders/side-right.webp'
import ChoiceGroup from '../common/ChoiceGroup.vue'
import DateTimePicker from '../common/DateTimePicker.vue'
import FormIntro from './FormIntro.vue'
import { loadDraft, loadPref, saveDraft, savePref } from '../../utils/draftStorage.js'
import { seoulToday, seoulTime } from '../../utils/dateUtils.js'

const props = defineProps({
  initial: { type: Object, default: null },
  saving: { type: Boolean, default: false },
})
const emit = defineEmits(['submit', 'dirty'])

const pref = loadPref()
const draft = !props.initial ? loadDraft('feeding') : null
const form = reactive({
  date: seoulToday(),
  time: seoulTime(),
  feedingType: pref.feedingType || 'breast',
  amount: pref.amount || 80,
  breastSide: pref.breastSide || 'left',
  duration: pref.duration || 15,
  burped: true,
  memo: '',
  ...(draft || {}),
})

if (props.initial) {
  Object.assign(form, {
    date: props.initial.fileDate,
    time: props.initial.time.slice(0, 5),
    feedingType: props.initial.data.feedingType,
    amount: props.initial.data.amount || pref.amount || 80,
    breastSide: props.initial.data.breastSide || 'left',
    duration: props.initial.data.duration || 15,
    burped: props.initial.data.burped,
    memo: props.initial.memo || '',
  })
}

const needsAmount = computed(() => form.feedingType !== 'breast')
const needsNursing = computed(() => form.feedingType !== 'formula')
const quickAmounts = [40, 60, 80, 100, 120]
const amountInput = ref(null)
const customAmount = computed(() => !quickAmounts.includes(Number(form.amount)))

function selectCustomAmount() {
  if (!customAmount.value) form.amount = ''
  amountInput.value?.focus()
}
const feedingTypes = [
  { value: 'breast', label: '모유', image: breastIcon },
  { value: 'formula', label: '분유', image: formulaIcon },
  { value: 'mixed', label: '혼합', image: mixedIcon },
]
const sideOptions = [
  { value: 'left', label: '왼쪽', image: sideLeftIcon },
  { value: 'right', label: '오른쪽', image: sideRightIcon },
  { value: 'both', label: '양쪽', image: sideBothIcon },
]

watch(form, () => {
  emit('dirty', true)
  if (!props.initial) saveDraft('feeding', { ...form })
}, { deep: true })

function clampDuration() {
  const value = Number(form.duration)
  form.duration = Number.isFinite(value) ? Math.min(180, Math.max(1, Math.round(value))) : 1
}

function changeDuration(delta) {
  form.duration = Math.min(180, Math.max(1, Number(form.duration || 0) + delta))
}

function submit() {
  if (needsNursing.value) clampDuration()
  const data = {
    feedingType: form.feedingType,
    amount: needsAmount.value ? Number(form.amount) : null,
    breastSide: needsNursing.value ? form.breastSide : null,
    duration: needsNursing.value ? Number(form.duration) : null,
    burped: form.burped,
  }
  savePref({
    feedingType: form.feedingType,
    amount: Number(form.amount) || 80,
    breastSide: form.breastSide,
    duration: Number(form.duration) || 15,
  })
  emit('submit', {
    date: form.date,
    time: form.time,
    type: 'feeding',
    memo: form.memo,
    data,
  })
}
</script>

<template>
  <form class="form-card" @submit.prevent="submit">
    <FormIntro title="수유 기록" :image="feedingArt" />
    <div class="stack">
      <DateTimePicker v-model:date="form.date" v-model:time="form.time" legend="날짜 및 시간" />
      <div>
        <p class="field-label">수유 종류</p>
        <ChoiceGroup v-model="form.feedingType" label="수유 종류" :options="feedingTypes" />
      </div>
      <div v-if="needsAmount">
        <p class="field-label">섭취량 (ml)</p>
        <div class="choice-grid choice-compact amount-grid">
          <button
            v-for="amount in quickAmounts"
            :key="amount"
            type="button"
            class="choice"
            :aria-pressed="Number(form.amount) === amount"
            @click="form.amount = amount"
          >
            {{ amount }}
          </button>
          <button type="button" class="choice" :aria-pressed="customAmount" @click="selectCustomAmount">직접입력</button>
        </div>
        <label class="field">
          <span class="sr-only">섭취량 직접 입력, 밀리리터</span>
          <input ref="amountInput" v-model.number="form.amount" type="number" min="1" max="500" step="1" required inputmode="numeric" placeholder="ml 입력하세요." />
        </label>
      </div>
      <div v-if="needsNursing">
        <p class="field-label">수유 방향</p>
        <ChoiceGroup v-model="form.breastSide" label="수유 방향" variant="pill" :columns="sideOptions.length" :options="sideOptions" />
      </div>
      <div v-if="needsNursing">
        <p class="field-label">수유 시간 (분)</p>
        <div class="stepper duration-stepper">
          <Clock :size="18" aria-hidden="true" />
          <button type="button" aria-label="수유 시간 1분 줄이기" @click="changeDuration(-1)">−</button>
          <input
            v-model.number="form.duration"
            class="duration-input"
            type="number"
            min="1"
            max="180"
            step="1"
            inputmode="numeric"
            required
            aria-label="수유 시간, 분"
            @blur="clampDuration"
          />
          <button type="button" aria-label="수유 시간 1분 늘리기" @click="changeDuration(1)">+</button>
          <span class="stepper-unit">분</span>
        </div>
      </div>
      <label class="field">
        <span class="field-label">메모 (선택사항)</span>
        <textarea v-model="form.memo" maxlength="300" placeholder="수유 중 특이사항을 입력해주세요."></textarea>
      </label>
      <button class="primary" type="submit" :disabled="saving">
        <CircleCheck :size="18" aria-hidden="true" />
        {{ saving ? '저장 중' : '기록 저장' }}
      </button>
    </div>
  </form>
</template>
