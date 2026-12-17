<template>
  <section class="page">
    <div class="page-head">
      <button class="back-btn" @click="$emit('back')">← Volver</button>
      <div>
        <p class="eyebrow">TIENDA</p>
        <h1>Equipa tu garaje</h1>
      </div>
      <div class="page-money">
        <small>Saldo disponible</small>
        <b>{{ money(state.money) }}</b>
      </div>
    </div>

    <div class="tabs shop-tabs">
      <button :class="{ active: tab === 'cars' }" @click="tab = 'cars'">Vehículos</button>
      <button
        v-for="k in PART_KEYS"
        :key="k"
        :class="{ active: tab === k }"
        @click="tab = k"
      >
        {{ PARTS[k].name }}
      </button>
    </div>

    <div v-if="tab === 'cars'" class="card-grid cars-grid">
      <article v-for="car in CARS" :key="car.id" class="shop-card car-card" :class="{ owned: ownsCar(car.id), active: state.activeCar === car.id }">
        <div class="car-thumb">
          <img :src="carImage(car)" :alt="car.name" />
          <span v-if="ownsCar(car.id)" class="badge owned-badge">EN TU GARAJE</span>
          <span v-else-if="state.money < car.price" class="badge locked-badge">SALDO INSUFICIENTE</span>
        </div>
        <div class="card-body">
          <div class="card-title">
            <div>
              <small>{{ car.brand }}</small>
              <h3>{{ car.name }}</h3>
            </div>
            <b class="price">{{ money(car.price) }}</b>
          </div>
          <StatBars :stats="car.stats" compact />
          <button
            class="btn full"
            :class="ownsCar(car.id) ? (state.activeCar === car.id ? 'ghost' : 'secondary') : 'primary'"
            :disabled="!ownsCar(car.id) && state.money < car.price"
            @click="selectCar(car)"
          >
            {{ ownsCar(car.id) ? (state.activeCar === car.id ? 'En uso' : 'Seleccionar') : 'Comprar' }}
          </button>
        </div>
      </article>
    </div>

    <div v-else class="card-grid parts-grid">
      <article
        v-for="(item, tier) in PARTS[tab].items"
        :key="tier"
        class="shop-card part-card"
        :class="{ owned: ownsPart(tab, tier) }"
      >
        <div class="part-head">
          <span class="part-icon">{{ PARTS[tab].icon }}</span>
          <div>
            <small>Nivel {{ tier + 1 }}</small>
            <h3>{{ item.name }}</h3>
          </div>
          <b class="price">{{ money(item.price) }}</b>
        </div>
        <div class="tier-meter">
          <span v-for="n in 6" :key="n" :class="{ on: n <= tier + 1 }"></span>
        </div>
        <p class="part-bonus">{{ bonusText(tab, tier) }}</p>
        <button
          class="btn full"
          :class="ownsPart(tab, tier) ? 'ghost' : 'primary'"
          :disabled="ownsPart(tab, tier) || state.money < item.price"
          @click="selectPart(tier)"
        >
          {{ ownsPart(tab, tier) ? 'Comprado' : 'Comprar' }}
        </button>
      </article>
    </div>

    <transition name="toast">
      <div v-if="toast" class="toast" :class="toast.type">{{ toast.text }}</div>
    </transition>
  </section>
</template>

<script setup>
import { ref } from 'vue'
import { state, ownsCar, buyCar, ownsPart, buyPart } from '../game/state'
import { CARS, PARTS, PART_KEYS, PART_BONUS, money } from '../game/catalog'
import { carImage } from '../game/textures'
import StatBars from './StatBars.vue'

defineEmits(['back'])

const tab = ref('cars')
const toast = ref(null)
let toastTimer = null

function showToast(text, type = 'ok') {
  toast.value = { text, type }
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.value = null }, 2200)
}

function selectCar(car) {
  if (ownsCar(car.id)) {
    state.activeCar = car.id
    showToast(`${car.name} seleccionado`)
    return
  }
  if (state.money < car.price) {
    showToast('Saldo insuficiente', 'bad')
    return
  }
  if (buyCar(car)) showToast(`${car.name} comprado. ¡Ya es tuyo!`)
}

function selectPart(tier) {
  const item = PARTS[tab.value].items[tier]
  if (ownsPart(tab.value, tier)) return
  if (state.money < item.price) {
    showToast('Saldo insuficiente', 'bad')
    return
  }
  if (buyPart(tab.value, tier)) showToast(`${item.name} comprado. Móntalo en Modificar.`)
}

const STAT_LABELS = { speed: 'Velocidad', accel: 'Aceleración', handling: 'Manejo', brakes: 'Frenada' }

function bonusText(cat, tier) {
  const bonus = PART_BONUS[cat]
  const lvl = tier + 1
  return Object.keys(bonus)
    .map((k) => `+${(bonus[k] * lvl).toFixed(1).replace('.', ',')} ${STAT_LABELS[k]}`)
    .join(' · ')
}
</script>
