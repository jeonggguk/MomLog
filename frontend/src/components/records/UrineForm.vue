<script setup>
import { reactive, watch } from 'vue'
import urineArt from '../../assets/placeholders/quick-urine.webp'
import urineNormal from '../../assets/placeholders/choice-urine-normal.webp'
import urineLow from '../../assets/placeholders/choice-urine-low.webp'
import urineVeryLow from '../../assets/placeholders/choice-urine-very-low.webp'
import urineOther from '../../assets/placeholders/choice-urine-other.webp'
import ChoiceGroup from '../common/ChoiceGroup.vue'
import DateTimePicker from '../common/DateTimePicker.vue'
import FormIntro from './FormIntro.vue'
import { loadDraft, saveDraft } from '../../utils/draftStorage.js'
import { seoulToday, seoulTime } from '../../utils/dateUtils.js'

const props = defineProps({
  initial: { type: Object, default: null },
  saving: { type: Boolean, default: false },
})
const emit = defineEmits(['submit', 'dirty'])
const draft = !props.initial ? loadDraft('urine') : null
const form = reactive({
  date: seoulToday(),
  time: seoulTime(),
  changed: true,
  status: 'normal',
  memo: '',
  ...(draft || {}),
})

if (props.initial) {
  Object.assign(form, {
    date: props.initial.fileDate,
    time: props.initial.time.slice(0, 5),
    changed: props.initial.data.changed,
    status: props.initial.data.status,
    memo: props.initial.memo || '',
  })
}

watch(form, () => {
  emit('dirty', true)
  if (!props.initial) saveDraft('urine', { ...form })
}, { deep: true })

function submit() {
  emit('submit', {
    date: form.date,
    time: form.time,
    type: 'diaper',
    memo: form.memo,
    data: { diaperType: 'urine', changed: form.changed, status: form.status },
  })
}
</script>

<template>
  <form class="form-card" @submit.prevent="submit">
    <FormIntro title="소변 기록" subtitle="소변 본 내용을 기록해 주세요" :image="urineArt" />
    <div class="stack">
      <DateTimePicker v-model:date="form.date" v-model:time="form.time" legend="발생 시간" />
      <div>
        <p class="field-label">기저귀 교체</p>
        <label class="check-row">
          <input v-model="form.changed" type="checkbox" />
          기저귀를 교체했어요
        </label>
      </div>
      <div>
        <p class="field-label">소변 양상 (선택)</p>
        <ChoiceGroup
          v-model="form.status"
          label="소변 양상"
          :options="[
            { value: 'normal', label: '정상', image: urineNormal },
            { value: 'low', label: '약간 적음', image: urineLow },
            { value: 'very_low', label: '매우 적음', image: urineVeryLow },
            { value: 'other', label: '기타', image: urineOther },
          ]"
          :columns="2"
        />
      </div>
      <label class="field">
        <span class="field-label">메모 (선택사항)</span>
        <textarea v-model="form.memo" maxlength="300" placeholder="소변 상태에 대한 메모를 입력해 주세요."></textarea>
      </label>
      <button class="primary" type="submit" :disabled="saving">
        <span aria-hidden="true">✓</span>
        {{ saving ? '저장 중' : '기록 저장' }}
      </button>
    </div>
  </form>
</template>
