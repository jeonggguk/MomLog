<script setup>
import { computed } from 'vue'

const props = defineProps({
  points: { type: Array, default: () => [] },
  kind: { type: String, default: 'line' },
  unit: { type: String, default: '' },
  color: { type: String, default: '#5b35c8' },
  label: { type: String, required: true },
})

const drawn = computed(() => props.points.filter((point) => point.value != null && !Number.isNaN(Number(point.value))))

const geometry = computed(() => {
  const items = drawn.value
  if (!items.length) return null
  const width = 320
  const height = 180
  const pad = { left: 36, right: 22, top: 16, bottom: 32 }
  const values = items.map((item) => Number(item.value))
  let min = Math.min(...values)
  let max = Math.max(...values)
  if (props.kind === 'bar') min = 0
  if (max <= min) max = min + 1
  const span = max - min
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom
  const coords = items.map((item, index) => {
    const x = items.length === 1 ? pad.left + innerW / 2 : pad.left + (index / (items.length - 1)) * innerW
    const y = pad.top + (1 - (Number(item.value) - min) / span) * innerH
    return { ...item, x, y }
  })
  const ticks = [max, min].map((value, index) => ({
    value,
    y: pad.top + index * innerH,
  }))
  return { width, height, coords, ticks, line: coords.map((point) => `${point.x},${point.y}`).join(' ') }
})
</script>

<template>
  <div v-if="geometry">
    <svg class="chart-svg" :viewBox="`0 0 ${geometry.width} ${geometry.height}`" role="img" :aria-label="label">
      <line
        v-for="tick in geometry.ticks"
        :key="tick.value"
        x1="36"
        :x2="geometry.width - 8"
        :y1="tick.y"
        :y2="tick.y"
        stroke="#e6def5"
      />
      <text v-for="tick in geometry.ticks" :key="`t-${tick.value}`" x="0" :y="tick.y + 4" font-size="10" fill="#5e5674">
        {{ tick.value }}
      </text>
      <template v-if="kind === 'bar'">
        <rect
          v-for="point in geometry.coords"
          :key="point.label + point.value"
          :x="point.x - 8"
          :y="point.y"
          width="16"
          :height="Math.max(2, geometry.height - 28 - point.y)"
          :fill="color"
          rx="5"
        />
      </template>
      <template v-else>
        <polyline v-if="geometry.coords.length > 1" :points="geometry.line" fill="none" :stroke="color" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
        <circle v-for="point in geometry.coords" :key="point.label + point.value" :cx="point.x" :cy="point.y" r="4" :fill="color" />
      </template>
      <text
        v-for="(point, index) in geometry.coords"
        :key="`l-${point.label}`"
        :x="point.x"
        :y="geometry.height - 12"
        text-anchor="middle"
        font-size="10"
        fill="#5e5674"
      >
        {{ index % Math.ceil(geometry.coords.length / 6) === 0 ? point.label : '' }}
      </text>
    </svg>
    <table class="sr-only">
      <caption>{{ label }}</caption>
      <tbody>
        <tr v-for="point in drawn" :key="point.label">
          <th scope="row">{{ point.label }}</th>
          <td>{{ point.value }}{{ unit }}</td>
        </tr>
      </tbody>
    </table>
  </div>
  <p v-else class="empty">이 기간에는 표시할 기록이 없어요.</p>
</template>
