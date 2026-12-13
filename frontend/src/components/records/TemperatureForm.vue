<script setup>
import { reactive, watch } from 'vue'
import ChoiceGroup from '../common/ChoiceGroup.vue'
import DateTimePicker from '../common/DateTimePicker.vue'
import { loadDraft, loadPref, saveDraft, savePref } from '../../utils/draftStorage.js'
import { seoulToday, seoulTime } from '../../utils/dateUtils.js'

const props = defineProps({
  initial: { type: Object, default: null },
  saving: { type: Boolean, default: false },
})
const emit = defineEmits(['submit', 'dirty'])
const pref = loadPref()
const draft = !props.initial ? loadDraft('temperature') : null
const form = reactive({
  date: seoulToday(),
  time: seoulTime(),
  celsius: 36.7,
  method: pref.tempMethod || 'ear',
  memo: '',
  ...(draft || {}),
})

if (props.initial) {
  Object.assign(form, {
    date: props.initial.fileDate,
    time: props.initial.time.slice(0, 5),
    celsius: props.initial.data.celsius,
    method: props.initial.data.method,
    memo: props.initial.memo || '',
  })
}

watch(form, () => {
  emit('dirty', true)
  if (!props.initial) saveDraft('temperature', { ...form })
}, { deep: true })

function submit() {
  savePref({ tempMethod: form.method })
  emit('submit', {
    date: form.date,
    time: form.time,
    type: 'temperature',
    memo: form.memo,
    data: { celsius: Number(form.celsius), method: form.method },
  })
}
</script>

<template>
  <form class="form-card" @submit.prevent="submit">
    <div class="form-card-head">
      <div>
        <h2>🌡️ 체온 기록</h2>
        <p class="subtle">소수점 한 자리까지 남겨 주세요</p>
      </div>
      <span class="form-art" aria-hidden="true">🌡️</span>
    </div>
    <div class="stack">
      <DateTimePicker v-model:date="form.date" v-model:time="form.time" legend="측정 시간" />
      <label class="field">
        <span class="field-label">체온 (℃)</span>
        <input v-model.number="form.celsius" class="temp-readout" type="number" min="34" max="42" step="0.1" required inputmode="decimal" />
      </label>
      <input v-model.number="form.celsius" type="range" min="34" max="42" step="0.1" aria-label="체온 조절" />
      <div>
        <p class="field-label">측정 방식</p>
        <ChoiceGroup
          v-model="form.method"
          label="측정 방식"
          :options="[
            { value: 'ear', label: '귀 체온계' },
            { value: 'armpit', label: '액와 체온계' },
            { value: 'other', label: '기타' },
          ]"
        />
      </div>
      <label class="field">
        <span class="field-label">메모 (선택)</span>
        <textarea v-model="form.memo" maxlength="300" placeholder="체온과 관련된 특이사항을 입력해 주세요."></textarea>
      </label>
      <button class="primary" type="submit" :disabled="saving">{{ saving ? '저장 중' : '기록 저장' }}</button>
    </div>
  </form>
</template>
