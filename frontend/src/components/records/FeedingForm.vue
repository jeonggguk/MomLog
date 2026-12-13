<script setup>
import { computed, reactive, watch } from 'vue'
import feedingArt from '../../assets/placeholders/feeding.svg'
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

watch(form, () => {
  emit('dirty', true)
  if (!props.initial) saveDraft('feeding', { ...form })
}, { deep: true })

function changeDuration(delta) {
  form.duration = Math.min(180, Math.max(1, Number(form.duration || 0) + delta))
}

function submit() {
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
    <FormIntro title="수유 기록" subtitle="수유한 내용을 입력해 주세요" :image="feedingArt" />
    <div class="stack">
      <DateTimePicker v-model:date="form.date" v-model:time="form.time" legend="수유 시간" />
      <div>
        <p class="field-label">수유 종류</p>
        <ChoiceGroup
          v-model="form.feedingType"
          label="수유 종류"
          :options="[
            { value: 'breast', label: '모유', emoji: '👶' },
            { value: 'formula', label: '분유', emoji: '🍼' },
            { value: 'mixed', label: '혼합', emoji: '💗' },
          ]"
        />
      </div>
      <div v-if="needsAmount">
        <p class="field-label">섭취량 (ml)</p>
        <div class="choice-grid" style="grid-template-columns: repeat(5, minmax(0, 1fr)); margin-bottom: 0.5rem">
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
        </div>
        <label class="field">
          <span class="sr-only">섭취량 직접 입력</span>
          <input v-model.number="form.amount" type="number" min="1" max="500" step="1" required inputmode="numeric" />
        </label>
      </div>
      <p v-else class="hint">모유는 먹은 양을 추정하지 않고, 수유 방향과 시간으로 남깁니다.</p>
      <div v-if="needsNursing">
        <p class="field-label">수유 위치</p>
        <ChoiceGroup
          v-model="form.breastSide"
          label="수유 위치"
          :options="[
            { value: 'left', label: '왼쪽' },
            { value: 'right', label: '오른쪽' },
            { value: 'both', label: '양쪽' },
          ]"
        />
      </div>
      <div v-if="needsNursing">
        <p class="field-label">수유 시간 (분)</p>
        <div class="stepper">
          <button type="button" aria-label="수유 시간 1분 줄이기" @click="changeDuration(-1)">−</button>
          <strong>{{ form.duration }} <span>분</span></strong>
          <button type="button" aria-label="수유 시간 1분 늘리기" @click="changeDuration(1)">+</button>
        </div>
      </div>
      <div>
        <p class="field-label">트림 여부</p>
        <label class="check-row">
          <input
            type="checkbox"
            :checked="form.burped === true"
            @change="form.burped = $event.target.checked"
          />
          트림했어요
        </label>
      </div>
      <label class="field">
        <span class="field-label">메모 (선택사항)</span>
        <textarea v-model="form.memo" maxlength="300" placeholder="수유 중 특이사항을 입력해 주세요."></textarea>
      </label>
      <button class="primary" type="submit" :disabled="saving">
        <span aria-hidden="true">✓</span>
        {{ saving ? '저장 중' : '기록 저장' }}
      </button>
    </div>
  </form>
</template>
