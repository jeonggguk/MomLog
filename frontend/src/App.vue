<script setup>
import { onErrorCaptured, onMounted, onUnmounted, ref } from 'vue'
import BaseModal from './components/common/BaseModal.vue'
import BottomNavigation from './components/common/BottomNavigation.vue'
import { closeConfirm, confirmState, toastState } from './composables/useFeedback.js'
import { isSupabaseConfigured, supabase } from './services/supabaseClient.js'
import { useBabyStore } from './stores/babyStore.js'
import { useRecordStore } from './stores/recordStore.js'

const configured = isSupabaseConfigured()
const baby = useBabyStore()
const records = useRecordStore()
const crashed = ref(false)
let channel = null

function subscribeLive() {
  if (!supabase) return
  channel = supabase.channel('momlog-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'records' }, () => records.publish())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'baby' }, () => {
      baby.load().catch(() => {})
    })
    .subscribe()
}

function onVisible() {
  if (document.visibilityState === 'visible') records.publish()
}

onMounted(() => {
  subscribeLive()
  document.addEventListener('visibilitychange', onVisible)
})
onUnmounted(() => {
  channel?.unsubscribe()
  document.removeEventListener('visibilitychange', onVisible)
})
onErrorCaptured(() => {
  crashed.value = true
  return false
})
</script>

<template>
  <a class="skip-link" href="#main">본문으로 이동</a>
  <p v-if="crashed" class="shell banner" role="alert">화면을 여는 중 문제가 생겼습니다. 새로고침해 주세요.</p>
  <main v-else-if="!configured" id="main" class="shell">
    <header class="hero">
      <p class="brand">🍼 우리 아기</p>
      <h1 style="margin-top: 1rem">엄마와 아빠의 기록</h1>
    </header>
    <p class="banner" role="status">
      Supabase 연결 정보가 없습니다. 프로젝트 루트의 <code>.env</code>에
      <code>VITE_SUPABASE_URL</code>과 <code>VITE_SUPABASE_ANON_KEY</code>를 넣고 개발 서버를 다시 실행해 주세요.
    </p>
  </main>
  <div v-else id="main">
    <router-view v-slot="{ Component }">
      <keep-alive>
        <component :is="Component" />
      </keep-alive>
    </router-view>
  </div>
  <BottomNavigation v-if="configured && !crashed" />
  <div v-if="toastState.message" class="toast-wrap">
    <p class="toast" role="status">{{ toastState.message }}</p>
  </div>
  <BaseModal :open="confirmState.open" :title="confirmState.title" @close="closeConfirm(false)">
    <h2 id="dialog-title">{{ confirmState.title }}</h2>
    <p>{{ confirmState.message }}</p>
    <div class="modal-actions">
      <button type="button" class="ghost" @click="closeConfirm(false)">취소</button>
      <button type="button" class="primary" @click="closeConfirm(true)">{{ confirmState.confirmLabel }}</button>
    </div>
  </BaseModal>
</template>
