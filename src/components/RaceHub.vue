<template>
  <section class="page races-page">
    <div class="page-head">
      <button class="back-btn" @click="$emit('back')">← Volver</button>
      <div>
        <p class="eyebrow">CARRERAS</p>
        <h1>Elige tu reto</h1>
      </div>
      <div class="page-money">
        <small>Circuitos</small>
        <b>{{ CIRCUITS.length }} + aleatorio</b>
      </div>
    </div>

    <div class="tabs">
      <button :class="{ active: tab === 'career' }" @click="tab = 'career'">Campeonato</button>
      <button :class="{ active: tab === 'free' }" @click="tab = 'free'">Modo libre</button>
    </div>

    <div class="circuit-panel">
      <div class="section-title">
        <h2>Circuito</h2>
        <span class="picked">
          {{ selected.random ? 'Aleatorio' : selected.name }}
          <em v-if="!selected.random">{{ biomeLabel(selected) }}</em>
        </span>
      </div>
      <div class="circuit-grid">
        <button
          v-for="c in circuits"
          :key="c.id"
          class="circuit-chip"
          :class="{ active: selected.id === c.id, random: c.random }"
          @click="selected = c"
        >
          <span class="c-name">{{ c.name }}</span>
          <span class="c-biome">{{ biomeLabel(c) }}</span>
        </button>
      </div>
    </div>

    <div v-if="tab === 'career'" class="bot-list">
      <article v-for="bot in BOTS" :key="bot.id" class="bot-card">
        <div class="bot-number">BOT {{ bot.id }}</div>
        <div class="bot-car">
          <img :src="carImage(botCar(bot))" :alt="bot.carName" />
        </div>
        <div class="bot-info">
          <h3>{{ bot.carName }}</h3>
          <div class="stars">{{ '★'.repeat(bot.stars) }}<span>{{ '★'.repeat(5 - bot.stars) }}</span></div>
          <div class="bot-meta">
            <span class="reward">{{ money(bot.reward) }}</span>
            <span class="bonus-tag">+20% con racha de 3</span>
          </div>
        </div>
        <div class="bot-side">
          <div class="streak">
            <small>Racha</small>
            <div class="streak-dots">
              <span v-for="n in 3" :key="n" :class="{ on: n <= (state.streak[bot.id] || 0) }"></span>
            </div>
            <b>{{ state.streak[bot.id] || 0 }}</b>
          </div>
          <button class="btn primary" @click="openRoulette(bot)">Correr</button>
        </div>
      </article>
    </div>

    <div v-else class="free-panel">
      <div class="free-card">
        <span class="free-icon">🏎️</span>
        <h2>1 Jugador</h2>
        <p>Compite contra 3 bots en el circuito elegido. Todos cuentan en la clasificación.</p>
        <button class="btn primary big" @click="startFree(false)">Jugar solo</button>
      </div>
      <div class="free-card">
        <span class="free-icon">👥</span>
        <h2>2 Jugadores</h2>
        <p>Pantalla dividida en el mismo ordenador. P1 con WASD, P2 con flechas.</p>
        <button class="btn primary big" @click="startFree(true)">Duelo local</button>
      </div>
    </div>

    <RouletteModal
      v-if="rouletteBot"
      :bot="rouletteBot"
      @close="rouletteBot = null"
      @start="startCareer"
    />
  </section>
</template>

<script setup>
import { ref } from 'vue'
import { BOTS, CIRCUITS, CIRCUIT_RANDOM, BIOMES, botCar, money } from '../game/catalog'
import { state, resolveCircuit } from '../game/state'
import { carImage } from '../game/textures'
import RouletteModal from './RouletteModal.vue'

const emit = defineEmits(['back', 'start'])

const tab = ref('career')
const circuits = [CIRCUIT_RANDOM, ...CIRCUITS]
const selected = ref(CIRCUIT_RANDOM)
const rouletteBot = ref(null)

function biomeLabel(c) {
  if (c.random) return 'Aleatorio'
  return BIOMES[c.biome]?.label || ''
}

function openRoulette(bot) {
  rouletteBot.value = bot
}

function startCareer(tiers) {
  const bot = rouletteBot.value
  rouletteBot.value = null
  emit('start', {
    mode: 'career',
    bot,
    circuit: resolveCircuit(selected.value),
    tiers,
  })
}

function startFree(versus) {
  emit('start', {
    mode: versus ? 'versus' : 'solo',
    bot: null,
    circuit: resolveCircuit(selected.value),
    tiers: null,
  })
}
</script>
