<template>
  <section class="page">
    <div class="page-head">
      <button class="back-btn" @click="$emit('back')">← Volver</button>
      <div>
        <p class="eyebrow">MODIFICAR</p>
        <h1>El taller</h1>
      </div>
      <div class="page-money">
        <small>Rendimiento total</small>
        <b class="perf-value">{{ performance(stats) }}</b>
      </div>
    </div>

    <div class="garage-strip">
      <button
        v-for="c in ownedCars"
        :key="c.id"
        class="garage-chip"
        :class="{ active: c.id === car.id }"
        @click="selectCar(c.id)"
      >
        <img :src="carImage(c)" :alt="c.name" />
        <span>{{ c.name }}</span>
      </button>
      <button class="garage-chip add" @click="$emit('shop')">
        <span class="plus">+</span>
        <span>Comprar coche</span>
      </button>
    </div>

    <div class="modify-layout">
      <aside class="showcase-card">
        <div class="showcase-image">
          <img :src="carImage(car)" :alt="car.name" />
        </div>
        <h2>{{ car.brand }} <span>{{ car.name }}</span></h2>
        <StatBars :stats="stats" />
        <div class="equipped-summary">
          <div v-for="k in PART_KEYS" :key="k" class="summary-row">
            <span>{{ PARTS[k].icon }} {{ PARTS[k].name }}</span>
            <b :class="{ empty: !equippedName(k) }">{{ equippedName(k) || 'Serie' }}</b>
          </div>
        </div>
      </aside>

      <div class="install-panel">
        <div class="hint-banner">
          Solo puedes montar piezas compradas. Toca una pieza para instalarla o quitarla.
        </div>

        <div v-for="k in PART_KEYS" :key="k" class="slot-group">
          <div class="slot-head">
            <span>{{ PARTS[k].icon }} {{ PARTS[k].name }}</span>
            <span class="owned-count">{{ ownedFor(k).length }}/6 compradas</span>
          </div>
          <div class="slot-grid">
            <button
              v-for="(item, tier) in PARTS[k].items"
              :key="tier"
              class="slot"
              :class="{
                equipped: levels[k] === tier + 1,
                owned: ownsPart(k, tier),
                locked: !ownsPart(k, tier),
              }"
              :title="item.name"
              @click="toggle(k, tier)"
            >
              <span class="slot-tier">{{ tier + 1 }}</span>
              <span class="slot-name">{{ item.name }}</span>
            </button>
          </div>
          <button v-if="levels[k]" class="remove-btn" @click="equipPart(k, null)">Quitar mejora</button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import {
  state, carById, carStats, performance, equippedLevels,
  ownsPart, equipPart,
} from '../game/state'
import { PARTS, PART_KEYS } from '../game/catalog'
import { carImage } from '../game/textures'
import StatBars from './StatBars.vue'

defineEmits(['back', 'shop'])

const car = computed(() => carById(state.activeCar))
const ownedCars = computed(() => state.ownedCars.map((id) => carById(id)))
const stats = computed(() => carStats(car.value.id))
const levels = computed(() => equippedLevels(car.value.id))

function selectCar(id) {
  state.activeCar = id
}

function equippedName(cat) {
  const lvl = levels.value[cat]
  return lvl ? PARTS[cat].items[lvl - 1].name : null
}

function toggle(cat, tier) {
  if (!ownsPart(cat, tier)) return
  const current = levels.value[cat]
  equipPart(cat, current === tier + 1 ? null : tier)
}

function ownedFor(cat) {
  return state.ownedParts[cat] || []
}
</script>
