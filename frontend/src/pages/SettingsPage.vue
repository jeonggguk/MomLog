<script setup>
import { onMounted, reactive, ref } from 'vue'
import AppHeader from '../components/common/AppHeader.vue'
import { confirmDialog, toast } from '../composables/useFeedback.js'
import { downloadBackup, restoreBackup } from '../services/settingsService.js'
import { useBabyStore } from '../stores/babyStore.js'

const baby = useBabyStore()
const error = ref('')
const saving = ref(false)
const form = reactive({
  name: '',
  birthDate: '',
  birthTime: '',
  birthWeight: '',
  theme: 'light',
  notifications: { enabled: false, feedingIntervalHours: 3 },
})
function fill(profile) {
  form.name = profile?.name || ''
  form.birthDate = profile?.birthDate || ''
  form.birthTime = profile?.birthTime || ''
  form.birthWeight = profile?.birthWeight ?? ''
  form.theme = profile?.theme || 'light'
  form.notifications = {
    enabled: Boolean(profile?.notifications?.enabled),
    feedingIntervalHours: profile?.notifications?.feedingIntervalHours || 3,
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
      theme: form.theme,
      notifications: form.notifications,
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
    await baby.savePhoto(image)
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

async function toggleTheme(theme) {
  form.theme = theme
  await saveProfile()
}

async function toggleAlarm(enabled) {
  form.notifications.enabled = enabled
  if (enabled && typeof Notification !== 'undefined' && Notification.permission === 'default') {
    await Notification.requestPermission()
  }
  await saveProfile()
}

async function restoreFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  try {
    const payload = JSON.parse(await file.text())
    const accepted = await confirmDialog({
      title: '백업으로 되돌릴까요?',
      message: '지금 있는 기록이 모두 백업 파일 내용으로 바뀝니다. 복원 전에 JSON 백업을 받아 두세요.',
      confirmLabel: '복원',
    })
    if (!accepted) return
    await restoreBackup(payload)
    await baby.load()
    fill(baby.profile)
    toast('기록을 복원했어요')
  } catch (err) {
    error.value = err.message || '복원 파일을 읽지 못했습니다.'
  }
}

</script>

<template>
  <main class="shell">
    <AppHeader title="설정" />
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <form class="card stack" @submit.prevent="saveProfile">
      <div class="profile-row">
        <div class="avatar">
          <img v-if="baby.photoUrl" :src="baby.photoUrl" alt="" />
          <span v-else aria-hidden="true">👶</span>
        </div>
        <div>
          <strong>{{ form.name || '우리 아기' }}</strong>
          <p class="subtle">엄마와 아빠가 함께 보는 기록</p>
        </div>
      </div>
      <label class="field"><span class="field-label">아기 이름</span><input v-model="form.name" maxlength="20" placeholder="우리 아기" /></label>
      <label class="field"><span class="field-label">출생일</span><input v-model="form.birthDate" type="date" /></label>
      <label class="field"><span class="field-label">출생 시간 (선택)</span><input v-model="form.birthTime" type="time" /></label>
      <label class="field"><span class="field-label">출생 체중 kg (선택)</span><input v-model="form.birthWeight" type="number" min="0.5" max="8" step="0.01" /></label>
      <label class="field">
        <span class="field-label">프로필 사진</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" @change="onPhoto" />
      </label>
      <button v-if="baby.profile?.hasProfileImage" type="button" class="ghost" @click="removePhoto">사진 지우기</button>
      <button class="primary" type="submit" :disabled="saving">{{ saving ? '저장 중' : '아기 정보 저장' }}</button>
    </form>

    <section class="menu-card section-gap">
      <button type="button" class="menu-row" @click="toggleAlarm(!form.notifications.enabled)">
        <span>수유 알림</span>
        <span>{{ form.notifications.enabled ? '켜짐' : '꺼짐' }}</span>
      </button>
      <div class="period-row" style="padding-bottom: 0.8rem">
        <button v-for="hour in [2, 3, 4]" :key="hour" type="button" :aria-pressed="form.notifications.feedingIntervalHours === hour" @click="form.notifications.feedingIntervalHours = hour; saveProfile()">
          {{ hour }}시간
        </button>
      </div>
      <button type="button" class="menu-row" @click="toggleTheme(form.theme === 'dark' ? 'light' : 'dark')">
        <span>화면 테마</span>
        <span>{{ form.theme === 'dark' ? '어둡게' : '밝게' }}</span>
      </button>
      <button type="button" class="menu-row" @click="downloadBackup">
        <span>JSON 백업 받기</span>
        <span aria-hidden="true">↓</span>
      </button>
      <label class="menu-row">
        <span>백업으로 복원</span>
        <input class="sr-only" type="file" accept="application/json" @change="restoreFile" />
        <span aria-hidden="true">↑</span>
      </label>
    </section>
  </main>
</template>
