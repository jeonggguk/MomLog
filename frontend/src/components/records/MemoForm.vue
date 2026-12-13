<script setup>
import { computed, reactive, watch } from 'vue'
import memoArt from '../../assets/placeholders/quick-memo.webp'
import memoBath from '../../assets/placeholders/choice-memo-bath.webp'
import memoMedication from '../../assets/placeholders/choice-memo-medication.webp'
import memoVaccination from '../../assets/placeholders/choice-memo-vaccination.webp'
import memoMedical from '../../assets/placeholders/choice-memo-medical.webp'
import memoHealth from '../../assets/placeholders/choice-memo-health.webp'
import memoGeneral from '../../assets/placeholders/choice-memo-general.webp'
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

const categories = [
  { value: 'bath', label: '목욕', image: memoBath },
  { value: 'medication', label: '투약', image: memoMedication },
  { value: 'vaccination', label: '예방접종', image: memoVaccination },
  { value: 'medical', label: '병원진료', image: memoMedical },
  { value: 'health', label: '건강', image: memoHealth },
  { value: 'general', label: '기타', image: memoGeneral },
]

function categoryOf(record) {
  if (!record) return 'general'
  if (record.type === 'memo') return record.data.category === 'other' ? 'general' : 'general'
  return record.type
}

// 수정 화면에서는 저장된 기록 종류가 카테고리이므로, 다른 분류로 바꾸지 못하게 둔다.
const lockedCategory = props.initial ? categoryOf(props.initial) : null
const categoryOptions = computed(() => categories.map((item) => ({
  ...item,
  disabled: lockedCategory != null && item.value !== lockedCategory,
})))

const draft = !props.initial ? loadDraft('memo') : null
const form = reactive({
  date: seoulToday(),
  time: seoulTime(),
  category: 'general',
  title: '',
  memo: '',
  duration: 10,
  name: '',
  dose: '',
  vaccine: '',
  organization: '',
  hospital: '',
  diagnosis: '',
  prescription: '',
  nextVisit: '',
  symptom: 'vomit',
  detail: '',
  ...(draft || {}),
})

if (props.initial) {
  const data = props.initial.data || {}
  Object.assign(form, {
    date: props.initial.fileDate,
    time: props.initial.time.slice(0, 5),
    category: categoryOf(props.initial),
    title: data.title || '',
    memo: props.initial.memo || '',
    duration: data.duration || 10,
    name: data.name || '',
    dose: data.dose || '',
    vaccine: data.vaccine || '',
    organization: data.organization || '',
    hospital: data.hospital || '',
    diagnosis: data.diagnosis || '',
    prescription: data.prescription || '',
    nextVisit: data.nextVisit || '',
    symptom: data.symptom || 'vomit',
    detail: data.detail || '',
  })
}

const contentCount = computed(() => form.memo.length)

watch(form, () => {
  emit('dirty', true)
  if (!props.initial) saveDraft('memo', { ...form })
}, { deep: true })

function submit() {
  const category = lockedCategory || form.category
  const base = { date: form.date, time: form.time, memo: form.memo }
  if (category === 'bath') {
    emit('submit', { ...base, type: 'bath', data: { duration: Number(form.duration) } })
    return
  }
  if (category === 'medication') {
    emit('submit', { ...base, type: 'medication', data: { name: form.name, dose: form.dose, takenTime: form.time } })
    return
  }
  if (category === 'vaccination') {
    emit('submit', { ...base, type: 'vaccination', data: { vaccine: form.vaccine, organization: form.organization } })
    return
  }
  if (category === 'medical') {
    emit('submit', {
      ...base,
      type: 'medical',
      data: {
        hospital: form.hospital,
        diagnosis: form.diagnosis,
        prescription: form.prescription,
        nextVisit: form.nextVisit,
      },
    })
    return
  }
  if (category === 'health') {
    emit('submit', { ...base, type: 'health', data: { symptom: form.symptom, detail: form.detail } })
    return
  }
  emit('submit', { ...base, type: 'memo', data: { title: form.title, category: 'general' } })
}
</script>

<template>
  <form class="form-card" @submit.prevent="submit">
    <FormIntro title="메모 기록" subtitle="기타 내용을 기록해 주세요" :image="memoArt" />
    <div class="stack">
      <DateTimePicker v-model:date="form.date" v-model:time="form.time" legend="기록 시간" />
      <div>
        <p class="field-label">카테고리 (선택사항)</p>
        <ChoiceGroup v-model="form.category" label="메모 분류" :columns="3" :options="categoryOptions" />
      </div>

      <label v-if="form.category === 'general'" class="field">
        <span class="field-label">제목</span>
        <input v-model="form.title" type="text" maxlength="40" required placeholder="예: 목욕, 예방접종 등" />
      </label>
      <label v-if="form.category === 'bath'" class="field">
        <span class="field-label">목욕 시간 (분)</span>
        <input v-model.number="form.duration" type="number" min="1" max="120" required />
      </label>
      <template v-if="form.category === 'medication'">
        <label class="field"><span class="field-label">약 이름</span><input v-model="form.name" required maxlength="40" /></label>
        <label class="field"><span class="field-label">복용량</span><input v-model="form.dose" required maxlength="40" placeholder="예: 2ml" /></label>
      </template>
      <template v-if="form.category === 'vaccination'">
        <label class="field"><span class="field-label">예방접종 종류</span><input v-model="form.vaccine" required maxlength="60" /></label>
        <label class="field"><span class="field-label">접종 기관 (선택)</span><input v-model="form.organization" maxlength="60" /></label>
      </template>
      <template v-if="form.category === 'medical'">
        <label class="field"><span class="field-label">병원명</span><input v-model="form.hospital" required maxlength="60" /></label>
        <label class="field"><span class="field-label">진료 내용</span><textarea v-model="form.diagnosis" required maxlength="200"></textarea></label>
        <label class="field"><span class="field-label">처방 및 안내 (선택)</span><textarea v-model="form.prescription" maxlength="300"></textarea></label>
        <label class="field"><span class="field-label">다음 방문 예정일 (선택)</span><input v-model="form.nextVisit" type="date" /></label>
      </template>
      <template v-if="form.category === 'health'">
        <div>
          <p class="field-label">증상</p>
          <ChoiceGroup
            v-model="form.symptom"
            label="증상"
            :columns="4"
            :options="[
              { value: 'vomit', label: '구토' },
              { value: 'cough', label: '기침' },
              { value: 'rash', label: '발진' },
              { value: 'other', label: '기타' },
            ]"
          />
        </div>
        <label class="field"><span class="field-label">증상 설명 (선택)</span><input v-model="form.detail" maxlength="200" /></label>
      </template>

      <label class="field">
        <span class="field-label">{{ form.category === 'general' ? '내용' : '메모 (선택사항)' }}</span>
        <textarea v-model="form.memo" maxlength="500" :required="form.category === 'general'" placeholder="기록할 내용을 입력해 주세요."></textarea>
        <span class="counter">{{ contentCount }} / 500</span>
      </label>
      <button class="primary" type="submit" :disabled="saving">
        <span aria-hidden="true">✓</span>
        {{ saving ? '저장 중' : '기록 저장' }}
      </button>
    </div>
  </form>
</template>
