<script setup>
import MetricChart from './MetricChart.vue'

defineProps({
  points: { type: Array, default: () => [] },
})
</script>

<template>
  <MetricChart :points="points" kind="line" unit="kg" color="#5b35c8" label="체중 변화. 기록이 있는 날만 연결합니다." />
</template>
