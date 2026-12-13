<script setup>
import { CalendarDays, ChartColumn, House, SquarePen } from 'lucide-vue-next'

const items = [
  { name: 'dashboard', label: '홈', icon: House },
  { name: 'record', label: '기록하기', icon: SquarePen },
  { name: 'calendar', label: '달력', icon: CalendarDays },
  { name: 'statistics', label: '통계', icon: ChartColumn },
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
      <component :is="item.icon" :size="22" aria-hidden="true" />
      {{ item.label }}
    </router-link>
  </nav>
</template>
