<template>
  <header class="topbar">
    <button class="brand" @click="$emit('home')" aria-label="GONZACAR, ir al inicio">
      <BrandLogo />
    </button>
    <div class="topbar-right">
      <div class="active-car">
        <img v-if="car" :src="carImage(car)" alt="" />
        <div>
          <small>Coche activo</small>
          <strong>{{ car ? car.brand + ' ' + car.name : '—' }}</strong>
        </div>
      </div>
      <div class="wallet">
        <span class="wallet-icon">€</span>
        <span>{{ money(state.money) }}</span>
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import BrandLogo from './BrandLogo.vue'
import { state, activeCar } from '../game/state'
import { carImage } from '../game/textures'
import { money } from '../game/catalog'

defineEmits(['home'])
const car = computed(() => activeCar())
</script>
