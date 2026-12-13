<script setup>
const items = [
  { tab: 'feeding', label: '수유', emoji: '🍼', tone: 'quick-feed' },
  { tab: 'urine', label: '소변', emoji: '💧', tone: 'quick-urine' },
  { tab: 'stool', label: '대변', emoji: '💩', tone: 'quick-stool' },
  { tab: 'sleep', label: '수면', emoji: '🌙', tone: 'quick-sleep' },
  { tab: 'temperature', label: '체온', emoji: '🌡️', tone: 'quick-temp' },
  { tab: 'memo', label: '메모', emoji: '📝', tone: 'quick-memo' },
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
      <span aria-hidden="true">{{ item.emoji }}</span>
      {{ item.label }}
    </router-link>
  </div>
</template>
