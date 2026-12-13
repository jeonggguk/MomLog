<script setup>
import { Calendar, Clock } from 'lucide-vue-next'
import { onMounted, reactive, ref } from 'vue'
import babyArt from '../assets/placeholders/baby.webp'
import AppHeader from '../components/common/AppHeader.vue'
import { confirmDialog, toast } from '../composables/useFeedback.js'
import { useBabyStore } from '../stores/babyStore.js'

const baby = useBabyStore()
const error = ref('')
const saving = ref(false)
const form = reactive({
  name: '',
  birthDate: '',
  birthTime: '',
  birthWeight: '',
})
function fill(profile) {
  form.name = profile?.name || ''
  form.birthDate = profile?.birthDate || ''
  form.birthTime = String(profile?.birthTime || '').slice(0, 5)
  form.birthWeight = profile?.birthWeight ?? ''
}

// 저장된 24시간제를 안내 문구와 같은 12시간제로 보여 준다.
function toMeridiem(value) {
  const match = /^(\d{2}):(\d{2})/.exec(String(value || ''))
  if (!match) return ''
  let hour = Number(match[1])
  const minute = Number(match[2])
  if (hour > 23 || minute > 59) return ''
  const period = hour >= 12 ? 'PM' : 'AM'
  hour = hour % 12 || 12
  return `${hour}:${String(minute).padStart(2, '0')} ${period}`
}

function openNativePicker(event) {
  const input = event.currentTarget
  if (typeof input.showPicker !== 'function') return
  try {
    input.showPicker()
  } catch {
    // 선택기가 이미 열려 있으면 브라우저 기본 동작을 그대로 둔다.
  }
}

onMounted(async () => {
  if (!baby.profile) await baby.load()
  fill(baby.profile)
})

function dataUrlBytes(dataUrl) {
  const body = dataUrl.split(',')[1] || ''
  return Math.floor(body.length * 0.75)
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    const url = URL.createObjectURL(file)
    image.onload = () => {
      const maxEdge = 960
      const scale = Math.min(1, maxEdge / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
      let quality = 0.82
      let dataUrl = canvas.toDataURL('image/jpeg', quality)
      while (dataUrlBytes(dataUrl) > 800 * 1024 && quality > 0.5) {
        quality -= 0.12
        dataUrl = canvas.toDataURL('image/jpeg', quality)
      }
      URL.revokeObjectURL(url)
      if (dataUrlBytes(dataUrl) > 800 * 1024) reject(new Error('사진이 너무 큽니다. 더 작은 사진을 선택해 주세요.'))
      else resolve(dataUrl)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('사진을 읽지 못했습니다.'))
    }
    image.src = url
  })
}

async function saveProfile() {
  saving.value = true
  error.value = ''
  try {
    await baby.save({
      name: form.name,
      birthDate: form.birthDate,
      birthTime: form.birthTime,
      birthWeight: form.birthWeight === '' ? null : Number(form.birthWeight),
    })
    toast('아기 정보를 저장했어요')
  } catch (err) {
    error.value = err.message
  } finally {
    saving.value = false
  }
}

async function onPhoto(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  try {
    const image = await compressImage(file)
    await baby.savePhoto(image, file.name)
    toast('사진을 바꿨어요')
  } catch (err) {
    error.value = err.message
  }
}

async function removePhoto() {
  const accepted = await confirmDialog({
    title: '프로필 사진을 지울까요?',
    message: '사진 파일만 지우고 나머지 아기 정보는 남겨 둡니다.',
    confirmLabel: '지우기',
  })
  if (!accepted) return
  await baby.removePhoto()
  toast('사진을 지웠어요')
}

</script>

<template>
  <main class="shell">
    <AppHeader title="설정" />
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <form class="card stack" @submit.prevent="saveProfile">
      <div class="profile-row">
        <div class="avatar">
          <img :src="babyArt" alt="" />
        </div>
        <div>
          <strong>{{ form.name || '우리 아기'}}</strong>
          <p class="subtle">엄마와 아빠가 함께 보는 기록</p>
        </div>
      </div>
      <label class="field"><span class="field-label">아기 이름</span><input v-model="form.name" maxlength="20" placeholder="홍길동" /></label>
      <label class="field">
        <span class="field-label">출생일</span>
        <span class="field-picker">
          <span class="field-picker-text" :class="{ 'is-placeholder': !form.birthDate }" aria-hidden="true">{{ form.birthDate || '2026-01-01' }}</span>
          <Calendar :size="18" aria-hidden="true" />
          <input class="picker-native" type="date" autocomplete="bday" :value="form.birthDate" @click="openNativePicker" @input="form.birthDate = $event.target.value" />
        </span>
      </label>
      <label class="field">
        <span class="field-label">출생 시간 (선택)</span>
        <span class="field-picker">
          <span class="field-picker-text" :class="{ 'is-placeholder': !form.birthTime }" aria-hidden="true">{{ form.birthTime ? toMeridiem(form.birthTime) : '12:00 AM' }}</span>
          <Clock :size="18" aria-hidden="true" />
          <input class="picker-native" type="time" step="60" :value="form.birthTime" @click="openNativePicker" @input="form.birthTime = $event.target.value" />
        </span>
      </label>
      <label class="field">
        <span class="field-label">출생 체중 (kg)</span>
        <input v-model="form.birthWeight" type="number" min="0.5" max="8" step="0.01" inputmode="decimal" placeholder="3.75" />
      </label>
      <label class="field">
        <span class="field-label">프로필 사진</span>
        <span class="field-picker">
          <span class="field-picker-text file-hint" :class="{ 'is-placeholder': !baby.profile?.profileFileName }">{{ baby.profile?.profileFileName || '사진을 업로드 하세요.(권장 사이즈 1440px, 720px)' }}</span>
          <input class="picker-native" type="file" accept="image/jpeg,image/png,image/webp" @change="onPhoto" />
        </span>
      </label>
      <button v-if="baby.profile?.hasProfileImage" type="button" class="ghost" @click="removePhoto">사진 지우기</button>
      <button class="primary" type="submit" :disabled="saving">{{ saving ? '저장 중' : '아기 정보 저장' }}</button>
    </form>
  </main>
</template>
