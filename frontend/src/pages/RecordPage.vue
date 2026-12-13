<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import AppHeader from '../components/common/AppHeader.vue'
import FeedingForm from '../components/records/FeedingForm.vue'
import MemoForm from '../components/records/MemoForm.vue'
import SleepForm from '../components/records/SleepForm.vue'
import StoolForm from '../components/records/StoolForm.vue'
import TemperatureForm from '../components/records/TemperatureForm.vue'
import UrineForm from '../components/records/UrineForm.vue'
import { confirmDialog, toast } from '../composables/useFeedback.js'
import { fetchDay, fetchOngoingSleep } from '../services/recordService.js'
import { useRecordStore } from '../stores/recordStore.js'
import { clearDraft } from '../utils/draftStorage.js'

const tabs = [
  { id: 'feeding', label: '수유' },
  { id: 'urine', label: '소변' },
  { id: 'stool', label: '대변' },
  { id: 'sleep', label: '수면' },
  { id: 'temperature', label: '체온' },
  { id: 'memo', label: '메모' },
]
const forms = { feeding: FeedingForm, urine: UrineForm, stool: StoolForm, sleep: SleepForm, temperature: TemperatureForm, memo: MemoForm }
const draftNames = { feeding: 'feeding', urine: 'urine', stool: 'stool', sleep: 'sleep', temperature: 'temperature', memo: 'memo' }

const route = useRoute()
const router = useRouter()
const records = useRecordStore()
const tab = ref(tabs.some((item) => item.id === route.query.tab) ? route.query.tab : 'feeding')
const editing = ref(null)
const ongoing = ref(null)
const ready = ref(false)
const saving = ref(false)
const error = ref('')
const dirty = ref(false)
const formKey = ref(0)
let stop = () => {}

const activeForm = computed(() => forms[tab.value])
// 수정으로 들어온 동안에는 다른 기록 종류로 옮기지 않는다.
const editingLocked = computed(() => Boolean(route.query.id))
const editForTab = computed(() => {
  if (!editing.value) return null
  const location = route.query.tab || tab.value
  return location === tab.value ? editing.value : null
})

function tabOf(record) {
  if (record.type === 'diaper') return record.data.diaperType === 'stool' ? 'stool' : 'urine'
  if (['bath', 'medication', 'vaccination', 'medical', 'health', 'memo'].includes(record.type)) return 'memo'
  return record.type
}

async function loadContext(silent = false) {
  try {
    ongoing.value = (await fetchOngoingSleep()).record
    if (route.query.id && route.query.date) {
      const day = records.tagDay(await fetchDay(route.query.date))
      editing.value = [...day.records, ...day.carryoverSleep].find((record) => record.id === route.query.id) || null
      if (!editing.value && !silent) error.value = '수정할 기록을 찾지 못했어요.'
      if (editing.value) tab.value = tabOf(editing.value)
    }
  } catch (err) {
    if (!silent) error.value = err.message
  } finally {
    ready.value = true
  }
}

function selectTab(id) {
  if (editingLocked.value) return
  tab.value = id
  dirty.value = false
  router.replace({ query: { ...route.query, tab: id } })
}

async function save(payload) {
  saving.value = true
  error.value = ''
  const editingThisTab = Boolean(editing.value) && tabOf(editing.value) === tab.value
  const id = editingThisTab ? editing.value.id : payload.recordId
  const fileDate = editingThisTab ? editing.value.fileDate : payload.fileDate
  try {
    if (id && fileDate) {
      await records.update(fileDate, id, payload)
      toast('기록을 수정했어요')
    } else {
      await records.create(payload)
      toast('기록했어요')
    }
    clearDraft(draftNames[tab.value])
    dirty.value = false
    if (editingThisTab) {
      router.back()
      return
    }
    ongoing.value = (await fetchOngoingSleep()).record
    editing.value = null
    formKey.value += 1
  } catch (err) {
    error.value = err.message
  } finally {
    saving.value = false
  }
}

watch(() => route.query.id, () => loadContext())
onMounted(async () => {
  await loadContext()
  stop = records.onRefresh(() => {
    if (!dirty.value) loadContext(true)
  })
})
onUnmounted(() => stop())

onBeforeRouteLeave(async () => {
  if (!dirty.value) return true
  return confirmDialog({
    title: '작성을 그만둘까요?',
    message: '입력하던 내용은 이 기기에 잠시 남겨 두어, 같은 탭으로 돌아오면 이어서 쓸 수 있어요.',
    confirmLabel: '나가기',
  })
})
</script>

<template>
  <main class="shell record-shell">
    <AppHeader title="기록하기" />
    <div class="tab-bar record-tabs" role="tablist" aria-label="기록 종류">
      <button
        v-for="item in tabs"
        :key="item.id"
        type="button"
        class="tab"
        role="tab"
        :aria-selected="tab === item.id"
        :disabled="editingLocked && item.id !== tab"
        @click="selectTab(item.id)"
      >
        {{ item.label }}
      </button>
    </div>
    <p v-if="error" class="error section-gap" role="alert">{{ error }}</p>
    <component
      :is="activeForm"
      v-if="ready"
      :key="`${tab}-${formKey}-${editing?.id || 'new'}`"
      :initial="editForTab"
      v-bind="tab === 'sleep' ? { ongoing } : {}"
      :saving="saving"
      @submit="save"
      @dirty="dirty = true"
    />
  </main>
</template>
