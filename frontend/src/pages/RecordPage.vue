<script setup>
import { computed, onMounted, onUnmounted, provide, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import feedIcon from '../assets/placeholders/quick-feeding.webp'
import memoIcon from '../assets/placeholders/quick-memo.webp'
import sleepIcon from '../assets/placeholders/quick-sleep.webp'
import stoolIcon from '../assets/placeholders/quick-stool.webp'
import tempIcon from '../assets/placeholders/quick-temperature.webp'
import urineIcon from '../assets/placeholders/quick-urine.webp'
import AppHeader from '../components/common/AppHeader.vue'
import FeedingForm from '../components/records/FeedingForm.vue'
import MemoForm from '../components/records/MemoForm.vue'
import SleepForm from '../components/records/SleepForm.vue'
import StoolForm from '../components/records/StoolForm.vue'
import TemperatureForm from '../components/records/TemperatureForm.vue'
import UrineForm from '../components/records/UrineForm.vue'
import { toast } from '../composables/useFeedback.js'
import { fetchDay, fetchOngoingSleep } from '../services/recordService.js'
import { useRecordStore } from '../stores/recordStore.js'
import { clearDraft } from '../utils/draftStorage.js'

const tabs = [
  { id: 'feeding', label: '수유', icon: feedIcon },
  { id: 'urine', label: '소변', icon: urineIcon },
  { id: 'stool', label: '대변', icon: stoolIcon },
  { id: 'sleep', label: '수면', icon: sleepIcon },
  { id: 'temperature', label: '체온', icon: tempIcon },
  { id: 'memo', label: '메모', icon: memoIcon },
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
const deleting = ref(false)
const error = ref('')
const dirty = ref(false)
const formKey = ref(0)
let stop = () => {}

const activeForm = computed(() => forms[tab.value])
const editor = reactive({
  get canDelete() {
    return Boolean(editing.value) && tabOf(editing.value) === tab.value
  },
  get deleting() {
    return deleting.value
  },
  get busy() {
    return saving.value || deleting.value
  },
  remove() {
    return removeRecord()
  },
})
provide('recordEditor', editor)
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
  if (saving.value || deleting.value) return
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

async function removeRecord() {
  if (!editing.value || saving.value || deleting.value) return
  deleting.value = true
  error.value = ''
  try {
    const removed = await records.remove(editing.value)
    if (!removed) return
    dirty.value = false
    clearDraft(draftNames[tab.value])
    router.back()
  } catch (err) {
    error.value = err.message
  } finally {
    deleting.value = false
  }
}

watch(() => route.fullPath, () => {
  if (route.name !== 'record') return
  const nextTab = tabs.some((item) => item.id === route.query.tab) ? route.query.tab : 'feeding'
  if (!route.query.id) {
    const wasEditing = Boolean(editing.value)
    editing.value = null
    tab.value = nextTab
    if (wasEditing) loadContext()
    return
  }
  if (editing.value?.id === route.query.id && tab.value === nextTab) return
  editing.value = null
  ready.value = false
  tab.value = nextTab
  loadContext()
})
onMounted(async () => {
  await loadContext()
  stop = records.onRefresh(() => {
    if (!dirty.value) loadContext(true)
  })
})
onUnmounted(() => stop())
</script>

<template>
  <main class="shell record-shell">
    <AppHeader title="기록하기" home />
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
        <img :src="item.icon" alt="" />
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
