<template>
  <div class="stat-bars" :class="{ compact }">
    <div v-for="row in rows" :key="row.key" class="stat-row">
      <span class="stat-label">{{ row.label }}</span>
      <div class="stat-track">
        <div class="stat-fill" :class="row.key" :style="{ width: pct(row.key) + '%' }"></div>
      </div>
      <span class="stat-value">{{ Math.round(stats[row.key] || 0) }}</span>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  stats: { type: Object, required: true },
  compact: { type: Boolean, default: false },
})

const rows = [
  { key: 'speed', label: 'Velocidad' },
  { key: 'accel', label: 'Aceleración' },
  { key: 'handling', label: 'Manejo' },
  { key: 'brakes', label: 'Frenada' },
]

function pct(key) {
  return Math.min(100, Math.round(((props.stats[key] || 0) / 125) * 100))
}
</script>
