<script setup>
import homeIcon from '../../assets/placeholders/nav-home.webp'
import recordIcon from '../../assets/placeholders/nav-record.webp'
import calendarIcon from '../../assets/placeholders/nav-calendar.webp'
import statsIcon from '../../assets/placeholders/nav-statistics.webp'

const items = [
  { name: 'dashboard', label: '홈', icon: homeIcon },
  { name: 'record', label: '기록하기', icon: recordIcon, plus: true },
  { name: 'calendar', label: '달력', icon: calendarIcon },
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
      <span v-if="item.plus" class="nav-plus" aria-hidden="true">
        <img :src="item.icon" alt="" />
      </span>
      <img v-else class="nav-icon" :src="item.icon" alt="" />
      {{ item.label }}
    </router-link>
  </nav>
</template>
