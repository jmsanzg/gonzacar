<template>
  <div class="modal-backdrop" @click.self="close">
    <div class="roulette-card">
      <header class="roulette-head">
        <div>
          <p class="eyebrow">RULETA DE MEJORAS</p>
          <h2>{{ bot.name }} <span>· {{ bot.carName }}</span></h2>
        </div>
        <img :src="carImage(car)" :alt="bot.carName" />
      </header>
      <p class="roulette-hint">Cada carrera el bot sortea sus piezas. Esto define su rendimiento en pista.</p>

      <div class="roulette-list">
        <div
          v-for="(cat, i) in PART_KEYS"
          :key="cat"
          class="roulette-row"
          :class="{ settled: settled[i] }"
        >
          <span class="r-cat">{{ PARTS[cat].icon }} {{ PARTS[cat].name }}</span>
          <span class="r-item" :class="'tier-' + display[i]">{{ itemName(cat, display[i]) }}</span>
          <span class="r-level">N{{ display[i] + 1 }}</span>
        </div>
      </div>

      <div class="modal-actions">
        <button class="btn ghost" @click="close">Cancelar</button>
        <button class="btn primary" :disabled="spinning" @click="run">
          {{ spinning ? 'Sorteando…' : '¡A correr!' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount, reactive, ref } from 'vue'
import { PARTS, PART_KEYS, botCar } from '../game/catalog'
import { randomTiers } from '../game/state'
import { carImage } from '../game/textures'

const props = defineProps({
  bot: { type: Object, required: true },
})
const emit = defineEmits(['close', 'start'])

const car = botCar(props.bot)
const tiers = randomTiers()
const display = reactive(PART_KEYS.map(() => 0))
const settled = reactive(PART_KEYS.map(() => false))
const spinning = ref(true)
let timer = null
let startAt = 0
let finished = false

function itemName(cat, tier) {
  return PARTS[cat].items[tier]?.name || '—'
}

function stopTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

onMounted(() => {
  startAt = performance.now()
  const settleAt = PART_KEYS.map((_, i) => 600 + i * 190)
  timer = setInterval(() => {
    const elapsed = performance.now() - startAt
    PART_KEYS.forEach((cat, i) => {
      if (elapsed >= settleAt[i]) {
        if (!settled[i]) {
          display[i] = tiers[cat]
          settled[i] = true
        }
      } else {
        display[i] = Math.floor(Math.random() * 6)
      }
    })
    if (PART_KEYS.every((_, i) => settled[i])) {
      spinning.value = false
      stopTimer()
    }
  }, 60)
})

onBeforeUnmount(stopTimer)

function close() {
  stopTimer()
  emit('close')
}

function run() {
  if (spinning.value || finished) return
  finished = true
  emit('start', { ...tiers })
}
</script>
