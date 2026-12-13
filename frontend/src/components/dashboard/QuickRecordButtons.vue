<script setup>
import feedingIcon from '../../assets/placeholders/quick-feeding.webp'
import memoIcon from '../../assets/placeholders/quick-memo.webp'
import sleepIcon from '../../assets/placeholders/quick-sleep.webp'
import stoolIcon from '../../assets/placeholders/quick-stool.webp'
import temperatureIcon from '../../assets/placeholders/quick-temperature.webp'
import urineIcon from '../../assets/placeholders/quick-urine.webp'

const items = [
  { tab: 'feeding', label: '수유', icon: feedingIcon, tone: 'quick-feed' },
  { tab: 'urine', label: '소변', icon: urineIcon, tone: 'quick-urine' },
  { tab: 'stool', label: '대변', icon: stoolIcon, tone: 'quick-stool' },
  { tab: 'sleep', label: '수면', icon: sleepIcon, tone: 'quick-sleep' },
  { tab: 'temperature', label: '체온', icon: temperatureIcon, tone: 'quick-temp' },
  { tab: 'memo', label: '메모', icon: memoIcon, tone: 'quick-memo' },
]
</script>

<template>
  <div class="quick-grid">
    <router-link
      v-for="item in items"
      :key="item.tab"
      class="quick-btn"
      :class="item.tone"
      :to="{ name: 'record', query: { tab: item.tab } }"
    >
      <img :src="item.icon" alt="" />
      {{ item.label }}
    </router-link>
  </div>
</template>
