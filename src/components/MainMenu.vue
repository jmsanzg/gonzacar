<template>
  <section class="menu-screen">
    <div class="hero-copy">
      <p class="eyebrow">TUNING · VELOCIDAD · GLORIA</p>
      <h1 class="game-title"><BrandLogo hero /></h1>
      <p class="tagline">
        Compra tu coche, monta las mejores piezas y derrota a los bots.
        Gana carreras para financiar tu garaje.
      </p>

      <div class="menu-actions">
        <button class="menu-btn" @click="$emit('go', 'races')">
          <span class="mb-icon">🏁</span>
          <span class="mb-text"><strong>Carreras</strong><small>Campeonato contra bots y multijugador local</small></span>
          <span class="mb-arrow">→</span>
        </button>
        <button class="menu-btn" @click="$emit('go', 'shop')">
          <span class="mb-icon">🛒</span>
          <span class="mb-text"><strong>Tienda</strong><small>Coches y mejoras para tu máquina</small></span>
          <span class="mb-arrow">→</span>
        </button>
        <button class="menu-btn" @click="$emit('go', 'modify')">
          <span class="mb-icon">🔧</span>
          <span class="mb-text"><strong>Modificar</strong><small>Instala lo comprado y ajusta tu coche</small></span>
          <span class="mb-arrow">→</span>
        </button>
      </div>

      <div class="controls-note">
        <span><b>1 jugador</b> W A S D</span>
        <span><b>2 jugadores</b> P1 WASD · P2 flechas</span>
      </div>
    </div>

    <aside class="garage-card">
      <p class="garage-label">TU GARAJE</p>
      <div class="garage-image">
        <img :src="carImage(car)" :alt="car.name" />
      </div>
      <h2>{{ car.brand }} <span>{{ car.name }}</span></h2>
      <StatBars :stats="stats" />
      <div class="garage-foot">
        <div>
          <small>Rendimiento</small>
          <b>{{ performance(stats) }}</b>
        </div>
        <div>
          <small>Coches</small>
          <b>{{ state.ownedCars.length }}/{{ CARS.length }}</b>
        </div>
      </div>
    </aside>
  </section>

  <footer class="menu-foot">
    <span>Los circuitos se generan al azar: cada carrera es distinta.</span>
    <button class="link-btn" @click="askReset">Reiniciar progreso</button>
  </footer>

  <div v-if="confirmReset" class="modal-backdrop" @click.self="confirmReset = false">
    <div class="mini-modal">
      <h3>¿Reiniciar progreso?</h3>
      <p>Perderás el dinero, los coches y las mejoras compradas.</p>
      <div class="modal-actions">
        <button class="btn ghost" @click="confirmReset = false">Cancelar</button>
        <button class="btn danger" @click="doReset">Reiniciar</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { state, activeCar, carStats, performance, resetProgress } from '../game/state'
import { CARS } from '../game/catalog'
import { carImage } from '../game/textures'
import StatBars from './StatBars.vue'
import BrandLogo from './BrandLogo.vue'

defineEmits(['go'])

const car = computed(() => activeCar())
const stats = computed(() => carStats(car.value.id))
const confirmReset = ref(false)

function askReset() {
  confirmReset.value = true
}

function doReset() {
  resetProgress()
  confirmReset.value = false
}
</script>
