<script setup>
import { useRouter } from 'vue-router'
import backIcon from '../../assets/icons/nav-back.svg?raw'
import homeIcon from '../../assets/icons/nav-home.svg?raw'

defineProps({
  title: { type: String, required: true },
  home: { type: Boolean, default: true },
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
      <span class="page-back-icon" aria-hidden="true" v-html="backIcon"></span>
    </button>
    <h1>{{ title }}</h1>
    <router-link v-if="home" class="icon-btn" :to="{ name: 'dashboard' }" aria-label="홈으로 이동">
      <span class="page-home-icon" aria-hidden="true" v-html="homeIcon"></span>
    </router-link>
    <span v-else class="icon-btn" aria-hidden="true"></span>
  </header>
</template>
