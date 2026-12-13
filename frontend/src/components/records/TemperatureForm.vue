<script setup>
import { reactive, watch } from 'vue'
import temperatureArt from '../../assets/placeholders/quick-temperature.webp'
import tempEar from '../../assets/placeholders/choice-temp-ear.webp'
import tempArmpit from '../../assets/placeholders/choice-temp-armpit.webp'
import tempOther from '../../assets/placeholders/choice-temp-other.webp'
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
    <FormIntro title="체온 기록" subtitle="체온을 입력해 주세요" :image="temperatureArt" />
    <div class="stack">
      <DateTimePicker v-model:date="form.date" v-model:time="form.time" legend="측정 시간" />
      <div class="temp-panel">
        <label class="field temp-readout-row">
          <span class="sr-only">체온 (℃)</span>
          <input v-model.number="form.celsius" class="temp-readout" type="number" min="34" max="42" step="0.1" required inputmode="decimal" aria-label="체온 섭씨" />
          <span class="temp-unit" aria-hidden="true">°C</span>
        </label>
        <input v-model.number="form.celsius" type="range" min="34" max="42" step="0.1" aria-label="체온 조절" />
        <div class="temp-scale" aria-hidden="true">
          <span>34°C</span>
          <span>36°C</span>
          <span>38°C</span>
          <span>40°C</span>
          <span>42°C</span>
        </div>
      </div>
      <div>
        <p class="field-label">측정 방식</p>
        <ChoiceGroup
          v-model="form.method"
          label="측정 방식"
          :options="[
            { value: 'ear', label: '귀체온계', image: tempEar },
            { value: 'armpit', label: '액와체온계', image: tempArmpit },
            { value: 'other', label: '기타', image: tempOther },
          ]"
        />
      </div>
      <label class="field">
        <span class="field-label">메모 (선택사항)</span>
        <textarea v-model="form.memo" maxlength="300" placeholder="체온과 관련된 특이사항을 입력해 주세요."></textarea>
      </label>
      <button class="primary" type="submit" :disabled="saving">
        <span aria-hidden="true">✓</span>
        {{ saving ? '저장 중' : '기록 저장' }}
      </button>
    </div>
  </form>
</template>
