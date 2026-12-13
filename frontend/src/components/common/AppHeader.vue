<script setup>
import { ChevronLeft, House } from 'lucide-vue-next'
import { useRouter } from 'vue-router'

defineProps({
  title: { type: String, required: true },
  home: { type: Boolean, default: false },
})

const router = useRouter()

function goBack() {
  if (window.history.length > 1) router.back()
  else router.push({ name: 'dashboard' })
}
</script>

<template>
  <header class="page-head">
    <button type="button" class="icon-btn" aria-label="이전 화면" @click="goBack">
      <ChevronLeft :size="24" aria-hidden="true" />
    </button>
    <h1>{{ title }}</h1>
    <router-link v-if="home" class="icon-btn" to="/" aria-label="홈으로 이동">
      <House :size="22" aria-hidden="true" />
    </router-link>
    <span v-else class="icon-btn" aria-hidden="true"></span>
  </header>
</template>
