<template>
  <div class="race-view">
    <div class="screens" :class="{ split: playerCount === 2 }">
      <div v-for="i in playerCount" :key="i" class="race-screen">
        <div class="host" :ref="(el) => setHost(el, i - 1)"></div>
        <div class="vignette"></div>

        <div class="hud">
          <div class="hud-top">
            <span class="tag">{{ playerCount === 2 ? 'J' + i : 'TÚ' }}</span>
            <span class="pill">VUELTA {{ Math.min(huds[i - 1].lap + 1, huds[i - 1].totalLaps) }}/{{ huds[i - 1].totalLaps }}</span>
            <span class="pill time">{{ formatTime(huds[i - 1].time) }}</span>
            <span v-if="huds[i - 1].place" class="pill place">{{ huds[i - 1].place }}º<span class="field-total">/{{ huds[i - 1].field }}</span></span>
          </div>

          <div v-if="huds[i - 1].rivalName" class="rival-strip">
            <span>{{ huds[i - 1].rivalName }}</span>
            <b :class="{ ahead: huds[i - 1].gap > 0, behind: huds[i - 1].gap < 0 }">
              {{ gapText(huds[i - 1].gap) }}
            </b>
          </div>

          <div v-if="minimapData[i - 1]" class="minimap">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <polygon :points="minimapData[i - 1].points" class="map-track" />
              <circle
                :cx="minimapData[i - 1].start.x"
                :cy="minimapData[i - 1].start.y"
                r="1.6"
                class="map-start"
              />
              <circle
                v-for="(car, idx) in mapCarsFor(i - 1)"
                :key="idx"
                :cx="car.x"
                :cy="car.y"
                :r="car.player ? 4.2 : car.other ? 3.4 : car.rival ? 3.2 : 2.1"
                :class="['map-car', car.player ? 'me' : car.other ? 'other' : car.rival ? 'rival' : 'traffic']"
              />
            </svg>
            <span class="map-label">PISTA</span>
          </div>

          <div class="hud-bottom">
            <div class="speedo">
              <span class="gear">{{ huds[i - 1].gear }}</span>
              <span class="speed">{{ huds[i - 1].speed }}</span>
              <span class="unit">km/h</span>
            </div>
            <div class="rpm-track"><span :style="{ width: huds[i - 1].rpm + '%' }"></span></div>
            <div v-if="huds[i - 1].lastLap" class="last-lap">Última: {{ formatTime(huds[i - 1].lastLap) }}</div>
          </div>

          <div class="controls-hint">
            {{ i === 1 ? 'W A S D' : 'FLECHAS' }}
          </div>

          <div v-if="huds[i - 1].finished" class="finished-chip">META</div>
        </div>

        <div
          v-if="huds[i - 1].countdown > 0 || huds[i - 1].go"
          class="start-lights"
          :class="{ go: huds[i - 1].go }"
        >
          <div
            class="start-gantry"
            role="img"
            :aria-label="huds[i - 1].go ? 'Semáforo de salida en verde, ¡ya!' : 'Semáforo de salida'"
          >
            <div class="gantry-rail"></div>
            <div class="light-pods">
              <div v-for="n in 4" :key="n" class="light-pod">
                <span class="bulb bulb--yellow" :class="{ on: huds[i - 1].countdown >= 3 }"></span>
                <span class="bulb bulb--green" :class="{ on: huds[i - 1].go }"></span>
                <span class="bulb bulb--red" :class="{ on: redLightOn(i - 1, n) }"></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <button class="race-sound" @click="toggleMute" :title="muted ? 'Activar sonido' : 'Silenciar'">
      {{ muted ? '🔇' : '🔊' }}
    </button>
    <button class="race-exit" @click="exit">✕ Salir</button>

    <div class="result-backdrop" v-if="showResult">
      <div class="result-card">
        <template v-if="mode === 'career'">
          <div class="result-kicker">{{ outcome && outcome.won ? 'CARRERA GANADA' : 'DERROTA' }}</div>
          <h2>{{ outcome && outcome.won ? '¡VICTORIA!' : 'El bot ha sido más rápido' }}</h2>
          <p v-if="outcome && outcome.won" class="prize">
            +{{ money(outcome.reward) }}
            <span v-if="outcome.bonus" class="bonus">RACHA ×3 · +20%</span>
          </p>
          <p v-else class="muted">Vuelve a intentarlo y sube de nivel tu coche.</p>
          <p class="muted" v-if="finalResult?.place">Puesto {{ finalResult.place }}/{{ finalResult.field }}</p>
          <p class="streak-line">
            Racha actual vs {{ bot?.name }}:
            <b>{{ outcome?.streak || 0 }}</b>
          </p>
        </template>

        <template v-else-if="mode === 'versus'">
          <div class="result-kicker">DUELO LOCAL</div>
          <h2>{{ finalResult && finalResult.winner === 0 ? '¡Gana el Jugador 1!' : '¡Gana el Jugador 2!' }}</h2>
          <div class="versus-times">
            <div><span>J1</span><b>{{ formatTime(finalResult?.times?.[0] || 0) }}</b></div>
            <div><span>J2</span><b>{{ formatTime(finalResult?.times?.[1] || 0) }}</b></div>
          </div>
        </template>

        <template v-else>
          <div class="result-kicker">MODO LIBRE</div>
          <h2>Carrera completada</h2>
          <p class="prize">{{ formatTime(finalResult?.time || 0) }}</p>
          <p class="muted">Puesto {{ finalResult?.place || 1 }}/{{ finalResult?.field || 1 }} · Última vuelta: {{ formatTime(finalResult?.lastLap || 0) }} · {{ circuit.name }}</p>
        </template>

        <div class="result-actions">
          <button class="btn ghost" @click="restart">Repetir</button>
          <button class="btn primary" @click="exit">Continuar</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount, reactive, ref, computed, nextTick } from 'vue'
import { CARS, money } from '../game/catalog'
import { carStats, activeCar, botStats, finishCareer } from '../game/state'

const props = defineProps({
  config: { type: Object, required: true },
})
const emit = defineEmits(['exit'])

const mode = props.config.mode
const bot = props.config.bot || null
const circuit = props.config.circuit
const playerCount = mode === 'versus' ? 2 : 1

const hosts = [null, null]
const engines = []
const huds = reactive([
  { lap: 0, totalLaps: 3, time: 0, lastLap: 0, speed: 0, countdown: 3, go: false, place: null, field: 1, gap: 0, rivalName: '', finished: false, gear: 1, rpm: 20, mapCars: [] },
  { lap: 0, totalLaps: 3, time: 0, lastLap: 0, speed: 0, countdown: 3, go: false, place: null, field: 1, gap: 0, rivalName: '', finished: false, gear: 1, rpm: 20, mapCars: [] },
])
const minimapData = reactive([null, null])
const showResult = ref(false)
const outcome = ref(null)
const finalResult = ref(null)
const muted = ref(false)
const raceResults = [null, null]
let disposed = false
let starting = false

const playerCarDef = computed(() => activeCar())
const stats = computed(() => carStats(playerCarDef.value.id))

const trafficPool = ['leon', 'bmw', 'audi', 'megane', 'scirocco']
function pickTraffic() {
  const shuffled = [...trafficPool].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, 3).map((id) => CARS.find((c) => c.id === id)).filter(Boolean)
}

function setHost(el, i) {
  hosts[i] = el
}

function formatTime(t) {
  if (!t) return '0:00.000'
  const m = Math.floor(t / 60)
  const s = Math.floor(t % 60)
  const ms = Math.floor((t % 1) * 1000)
  return `${m}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`
}

function gapText(gap) {
  const v = Math.round(Math.abs(gap || 0))
  if (v === 0) return '='
  return (gap > 0 ? '−' : '+') + v + ' m'
}

function redLightOn(index, pod) {
  const c = huds[index].countdown
  if (c <= 0 || c >= 3) return false
  if (c >= 2) return pod <= 2
  return true
}

function mapCarsFor(index) {
  const own = huds[index]?.mapCars || []
  if (mode !== 'versus') return own
  const other = huds[index === 0 ? 1 : 0]?.mapCars || []
  const otherPlayer = other.find((c) => c.player)
  return otherPlayer ? [...own, { ...otherPlayer, player: false, other: true }] : own
}

function makeRival() {
  if (mode !== 'career' || !bot) return null
  const perf = botStats(bot, props.config.tiers)
  return { car: perf.car, maxSpeed: perf.maxSpeed, accel: perf.accel, name: `${bot.name} · ${bot.carName}` }
}

async function createEngine(i) {
  const el = hosts[i]
  if (!el) return
  const width = Math.max(320, Math.floor(el.clientWidth || window.innerWidth))
  const height = Math.max(240, Math.floor(el.clientHeight || window.innerHeight))
  const isP2 = i === 1
  const { Racer3D } = await import('../game/three/racer3d')
  if (disposed) return
  const engine = new Racer3D({
    width,
    height,
    circuit,
    playerStats: stats.value,
    playerCar: playerCarDef.value,
    rival: makeRival(),
    trafficCars: pickTraffic(),
    trafficAreBots: mode === 'career' || mode === 'solo',
    quality: playerCount === 2 ? 'low' : 'high',
    controls: isP2
      ? { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }
      : { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS' },
    onUpdate: (data) => {
      huds[i] = { ...huds[i], ...data }
    },
    onFinish: (result) => handleFinish(i, result),
  })
  engines.push(engine)
  await engine.init(el)
  if (disposed) {
    engine.destroy()
    return
  }
  minimapData[i] = engine.minimap
}

function handleFinish(i, result) {
  if (disposed) return
  raceResults[i] = result
  huds[i] = { ...huds[i], finished: true }

  if (mode === 'career') {
    outcome.value = finishCareer(bot.id, result.won)
    finalResult.value = result
    showResult.value = true
  } else if (mode === 'solo') {
    finalResult.value = result
    showResult.value = true
  } else if (raceResults[0] && raceResults[1]) {
    const winner = raceResults[0].time <= raceResults[1].time ? 0 : 1
    finalResult.value = { winner, times: [raceResults[0].time, raceResults[1].time] }
    showResult.value = true
  }
}

async function start() {
  if (starting) return
  starting = true
  await nextTick()
  for (let i = 0; i < playerCount; i++) {
    await createEngine(i)
  }
  starting = false
}

function destroyEngines() {
  while (engines.length) {
    try { engines.pop().destroy() } catch { /* ya destruido */ }
  }
  for (const i of [0, 1]) {
    huds[i] = { lap: 0, totalLaps: 3, time: 0, lastLap: 0, speed: 0, countdown: 3, go: false, place: null, field: 1, gap: 0, rivalName: '', finished: false, gear: 1, rpm: 20, mapCars: [] }
    raceResults[i] = null
    minimapData[i] = null
  }
  for (const el of hosts) {
    if (el) el.innerHTML = ''
  }
}

async function restart() {
  showResult.value = false
  outcome.value = null
  finalResult.value = null
  destroyEngines()
  await start()
}

function exit() {
  emit('exit')
}

function toggleMute() {
  engines.forEach((e) => e.toggleMute())
  muted.value = !muted.value
}

onMounted(start)

onBeforeUnmount(() => {
  disposed = true
  destroyEngines()
})
</script>
