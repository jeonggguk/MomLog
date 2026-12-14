<script setup>
import { computed, onMounted, onUnmounted, ref, useSlots, watch } from 'vue'

const props = defineProps({
  points: { type: Array, default: () => [] },
  kind: { type: String, default: 'line' },
  unit: { type: String, default: '' },
  color: { type: String, default: '#5b35c8' },
  label: { type: String, required: true },
  selectable: { type: Boolean, default: false },
  series: { type: Array, default: () => [] },
})

const slots = useSlots()
const plot = ref(null)
const selected = ref(null)

function hasValue(point) {
  return point?.value != null && !Number.isNaN(Number(point.value))
}

const lines = computed(() => {
  if (props.series.length) return props.series
  return [{ label: props.label, color: props.color, points: props.points }]
})

const drawn = computed(() => lines.value.flatMap((line) => (line.points || []).filter(hasValue)))

const geometry = computed(() => {
  const groups = lines.value
  const seen = new Map()
  for (const line of groups) {
    for (const point of line.points || []) {
      if (!hasValue(point)) continue
      const key = point.key || point.date || point.label
      if (!seen.has(key)) seen.set(key, { key, label: point.label, date: point.date || '' })
    }
  }
  const extras = new Map()
  for (const line of groups) {
    for (const point of line.points || []) {
      if (!hasValue(point)) continue
      const key = point.key || point.date || point.label
      extras.set(key, { ...(extras.get(key) || {}), ...point, key })
    }
  }
  const categories = [...seen.values()]
  if (categories.every((item) => item.date)) categories.sort((left, right) => left.date.localeCompare(right.date))
  if (!categories.length) return null
  const width = 320
  const height = 180
  const pad = { left: 36, right: 22, top: 16, bottom: 32 }
  const values = []
  const lookup = groups.map((line) => {
    const byKey = new Map()
    for (const point of line.points || []) {
      if (!hasValue(point)) continue
      const value = Number(point.value)
      byKey.set(point.key || point.date || point.label, value)
      values.push(value)
    }
    return byKey
  })
  let min = Math.min(...values)
  let max = Math.max(...values)
  if (props.kind === 'bar') min = 0
  if (max <= min) max = min + 1
  const span = max - min
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom
  const xAt = (index) => (categories.length === 1 ? pad.left + innerW / 2 : pad.left + (index / (categories.length - 1)) * innerW)
  // 하루가 많을수록 막대를 좁혀 서로 겹치지 않게 한다.
  const pitch = categories.length <= 1 ? innerW : innerW / (categories.length - 1)
  const barWidth = Math.min(16, Math.max(2, pitch * 0.62))
  const yAt = (value) => pad.top + (1 - (value - min) / span) * innerH
  const plotted = groups.map((line, lineIndex) => {
    const coords = categories.map((item, index) => {
      const value = lookup[lineIndex].get(item.key)
      if (value == null) return { ...item, x: xAt(index), y: null, value: null }
      return { ...item, x: xAt(index), y: yAt(value), value }
    })
    const segments = []
    let current = []
    for (const point of coords) {
      if (point.value == null) {
        if (current.length) segments.push(current)
        current = []
        continue
      }
      current.push(point)
    }
    if (current.length) segments.push(current)
    return { label: line.label, color: line.color || props.color, coords, segments }
  })
  const ticks = [max, min].map((value, index) => ({
    value,
    y: pad.top + index * innerH,
  }))
  const hits = categories.map((item, index) => {
    const present = plotted.map((line) => line.coords[index]).filter((point) => point.value != null)
    if (!present.length) return null
    return {
      ...(extras.get(item.key) || {}),
      ...item,
      x: present[0].x,
      y: Math.min(...present.map((point) => point.y)),
      value: present[0].value,
    }
  }).filter(Boolean)
  return {
    width,
    height,
    categories,
    labels: categories.map((item, index) => ({ ...item, x: xAt(index) })),
    plotted,
    coords: plotted[0].coords.filter((point) => point.value != null),
    barWidth,
    hits,
    ticks,
  }
})

function seriesCell(line, key) {
  const value = line.coords.find((item) => item.key === key)?.value
  return value == null ? '없음' : `${value}${props.unit}`
}

function pointKey(point) {
  return point?.key || point?.date || point?.label
}

function samePoint(left, right) {
  if (!left || !right) return false
  return pointKey(left) === pointKey(right)
}

function toggle(point) {
  selected.value = samePoint(selected.value, point) ? null : point
}

function hitStyle(point) {
  const box = geometry.value
  if (!box) return {}
  const count = box.hits.length
  const slot = count <= 1 ? 48 : (box.width - 58) / (count - 1)
  const hit = Math.min(36, Math.max(4, slot * 0.9))
  return {
    left: `${(point.x / box.width) * 100}%`,
    width: `${(hit / box.width) * 100}%`,
    height: `${((box.height - 28) / box.height) * 100}%`,
  }
}

const tipStyle = computed(() => {
  const point = selected.value
  const box = geometry.value
  if (!point || !box) return {}
  const x = Math.min(78, Math.max(22, (point.x / box.width) * 100))
  const y = (point.y / box.height) * 100
  const below = point.y / box.height < 0.34
  return {
    left: `${x}%`,
    top: `${y}%`,
    transform: below ? 'translate(-50%, 10px)' : 'translate(-50%, calc(-100% - 10px))',
  }
})

function onPointer(event) {
  if (!selected.value || plot.value?.contains(event.target)) return
  selected.value = null
}

function onKey(event) {
  if (event.key === 'Escape') selected.value = null
}

watch(() => [
  props.points.map((point) => point.key || point.date || point.label).join('|'),
  props.series.map((line) => (line.points || []).map((point) => point.key || point.date || point.label).join('|')).join(';'),
].join('::'), () => {
  selected.value = null
})

onMounted(() => {
  document.addEventListener('pointerdown', onPointer)
  document.addEventListener('keydown', onKey)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', onPointer)
  document.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div v-if="geometry" ref="plot" class="chart-plot">
    <svg class="chart-svg" :class="{ 'is-selectable': selectable }" :viewBox="`0 0 ${geometry.width} ${geometry.height}`" role="img" :aria-label="label">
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
          :x="point.x - geometry.barWidth / 2"
          :y="point.y"
          :width="geometry.barWidth"
          :height="Math.max(2, geometry.height - 28 - point.y)"
          :class="{ 'is-selected': samePoint(selected, point) }"
          :fill="color"
          :rx="Math.min(3, geometry.barWidth / 2)"
        />
      </template>
      <template v-else>
        <template v-for="line in geometry.plotted" :key="line.label">
          <polyline
            v-for="(segment, index) in line.segments.filter((item) => item.length > 1)"
            :key="`${line.label}-${index}`"
            :points="segment.map((point) => `${point.x},${point.y}`).join(' ')"
            fill="none"
            :stroke="line.color"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <circle
            v-for="point in line.coords.filter((item) => item.value != null)"
            :key="`${line.label}-${point.key}`"
            :cx="point.x"
            :cy="point.y"
            :r="samePoint(selected, point) ? 6 : 4"
            :fill="line.color"
            :stroke="samePoint(selected, point) ? '#2c2544' : 'none'"
            stroke-width="2"
          />
        </template>
      </template>
      <text
        v-for="(point, index) in geometry.labels"
        :key="`l-${point.key}`"
        :x="point.x"
        :y="geometry.height - 12"
        text-anchor="middle"
        font-size="10"
        fill="#5e5674"
      >
        {{ index % Math.ceil(geometry.labels.length / 6) === 0 ? point.label : '' }}
      </text>
    </svg>
    <template v-if="selectable">
      <button
        v-for="point in geometry.hits"
        :key="`hit-${point.key || point.date || point.label}`"
        type="button"
        class="chart-bar-btn"
        :style="hitStyle(point)"
        :aria-pressed="samePoint(selected, point)"
        :aria-label="`${point.label} ${point.value}${unit} 상세`"
        @click="toggle(point)"
      />
    </template>
    <div v-if="selected && slots.detail" class="chart-tip" role="dialog" :aria-label="`${selected.label} 상세`" :style="tipStyle">
      <slot name="detail" :point="selected" />
    </div>
    <ul v-if="geometry.plotted.length > 1" class="chart-series-legend">
      <li v-for="line in geometry.plotted" :key="line.label">
        <i :style="{ background: line.color }" aria-hidden="true"></i>
        {{ line.label }}
      </li>
    </ul>
    <table class="sr-only">
      <caption>{{ label }}</caption>
      <thead v-if="geometry.plotted.length > 1">
        <tr>
          <th scope="col">날짜</th>
          <th v-for="line in geometry.plotted" :key="line.label" scope="col">{{ line.label }}</th>
        </tr>
      </thead>
      <tbody v-if="geometry.plotted.length > 1">
        <tr v-for="point in geometry.categories" :key="point.key">
          <th scope="row">{{ point.label }}</th>
          <td v-for="line in geometry.plotted" :key="line.label">{{ seriesCell(line, point.key) }}</td>
        </tr>
      </tbody>
      <tbody v-else>
        <tr v-for="point in drawn" :key="point.date || point.label">
          <th scope="row">{{ point.label }}</th>
          <td>{{ point.value }}{{ unit }}</td>
        </tr>
      </tbody>
    </table>
  </div>
  <p v-else class="hint chart-empty">이 기간에는 표시할 기록이 없어요.</p>
</template>
