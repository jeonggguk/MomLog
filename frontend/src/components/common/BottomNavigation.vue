<script setup>
import homeIcon from '../../assets/icons/nav-home.svg?raw'
import recordIcon from '../../assets/icons/nav-record.svg?raw'
import scheduleIcon from '../../assets/icons/nav-schedule.svg?raw'
import statsIcon from '../../assets/icons/nav-statistics.svg?raw'

const items = [
  { name: 'dashboard', label: '홈', icon: homeIcon },
  { name: 'record', label: '기록하기', icon: recordIcon },
  { name: 'calendar', label: '일과표', icon: scheduleIcon },
  { name: 'statistics', label: '통계', icon: statsIcon },
]
</script>

<template>
  <nav class="bottom-nav" aria-label="주요 메뉴">
    <router-link
      v-for="item in items"
      :key="item.name"
      class="nav-link"
      :to="{ name: item.name }"
    >
      <span class="nav-icon" aria-hidden="true" v-html="item.icon"></span>
      {{ item.label }}
    </router-link>
  </nav>
</template>
