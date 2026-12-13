<script setup>
import MetricChart from './MetricChart.vue'

defineProps({
  points: { type: Array, default: () => [] },
})
</script>

<template>
  <MetricChart :points="points" kind="bar" unit="ml" color="#6aa7ff" label="하루 수유량. 양을 남긴 날만 표시합니다." />
</template>
