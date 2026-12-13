<script setup>
import { reactive, watch } from 'vue'
import stoolArt from '../../assets/placeholders/quick-stool.webp'
import stoolYellow from '../../assets/placeholders/choice-stool-yellow.webp'
import stoolBrown from '../../assets/placeholders/choice-stool-brown.webp'
import stoolGreen from '../../assets/placeholders/choice-stool-green.webp'
import stoolColorOther from '../../assets/placeholders/choice-stool-color-other.webp'
import stoolLoose from '../../assets/placeholders/choice-stool-loose.webp'
import stoolUsual from '../../assets/placeholders/choice-stool-usual.webp'
import stoolHard from '../../assets/placeholders/choice-stool-hard.webp'
import stoolSmall from '../../assets/placeholders/choice-stool-small.webp'
import stoolAmount from '../../assets/placeholders/choice-stool-amount.webp'
import stoolLarge from '../../assets/placeholders/choice-stool-large.webp'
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
const draft = !props.initial ? loadDraft('stool') : null
const form = reactive({
  date: seoulToday(),
  time: seoulTime(),
  color: 'yellow',
  consistency: 'loose',
  amount: 'small',
  changed: true,
  memo: '',
  ...(draft || {}),
})

if (props.initial) {
  Object.assign(form, {
    date: props.initial.fileDate,
    time: props.initial.time.slice(0, 5),
    color: props.initial.data.color,
    consistency: props.initial.data.consistency,
    amount: props.initial.data.amount,
    changed: props.initial.data.changed,
    memo: props.initial.memo || '',
  })
}

watch(form, () => {
  emit('dirty', true)
  if (!props.initial) saveDraft('stool', { ...form })
}, { deep: true })

function submit() {
  emit('submit', {
    date: form.date,
    time: form.time,
    type: 'diaper',
    memo: form.memo,
    data: {
      diaperType: 'stool',
      color: form.color,
      consistency: form.consistency,
      amount: form.amount,
      changed: form.changed,
    },
  })
}
</script>

<template>
  <form class="form-card" @submit.prevent="submit">
    <FormIntro title="배변 기록" subtitle="대변 본 내용을 기록해 주세요" :image="stoolArt" />
    <div class="stack">
      <DateTimePicker v-model:date="form.date" v-model:time="form.time" legend="발생 시간" />
      <div>
        <p class="field-label">대변 상태</p>
        <ChoiceGroup
          v-model="form.color"
          label="대변 색상"
          :columns="4"
          :options="[
            { value: 'yellow', label: '노랑', image: stoolYellow },
            { value: 'brown', label: '갈색', image: stoolBrown },
            { value: 'green', label: '초록', image: stoolGreen },
            { value: 'other', label: '기타', image: stoolColorOther },
          ]"
        />
      </div>
      <div>
        <p class="field-label">묽기</p>
        <ChoiceGroup
          v-model="form.consistency"
          label="대변 묽기"
          :options="[
            { value: 'loose', label: '묽음', image: stoolLoose },
            { value: 'normal', label: '보통', image: stoolUsual },
            { value: 'hard', label: '단단함', image: stoolHard },
          ]"
        />
      </div>
      <div>
        <p class="field-label">양</p>
        <ChoiceGroup
          v-model="form.amount"
          label="대변 양"
          :options="[
            { value: 'small', label: '적음', image: stoolSmall },
            { value: 'normal', label: '보통', image: stoolAmount },
            { value: 'large', label: '많음', image: stoolLarge },
          ]"
        />
      </div>
      <label class="check-row">
        <input v-model="form.changed" type="checkbox" />
        기저귀를 교체했어요
      </label>
      <label class="field">
        <span class="field-label">메모 (선택사항)</span>
        <textarea v-model="form.memo" maxlength="300" placeholder="대변 상태에 대한 메모를 입력해 주세요."></textarea>
      </label>
      <button class="primary" type="submit" :disabled="saving">
        <span aria-hidden="true">✓</span>
        {{ saving ? '저장 중' : '기록 저장' }}
      </button>
    </div>
  </form>
</template>
