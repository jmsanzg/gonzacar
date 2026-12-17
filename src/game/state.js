import { reactive, watch } from 'vue'
import {
  CARS, PARTS, PART_KEYS, PART_BONUS, BOTS, START_MONEY,
  MAX_SPEED_BASE, MAX_SPEED_PER_STAT, CIRCUITS, botCar,
} from './catalog'

const KEY = 'gonzacar_save_v1'

function fresh() {
  const equipped = {}
  for (const car of CARS) equipped[car.id] = emptySlots()
  return {
    money: START_MONEY,
    ownedCars: ['golf'],
    activeCar: 'golf',
    ownedParts: { engine: [], turbo: [], transmission: [], exhaust: [], brakes: [], suspension: [] },
    equipped,
    streak: {},
    wins: 0,
    races: 0,
  }
}

function emptySlots() {
  const slots = {}
  for (const k of PART_KEYS) slots[k] = null
  return slots
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fresh()
    const saved = JSON.parse(raw)
    const base = fresh()
    const merged = { ...base, ...saved }
    merged.ownedParts = { ...base.ownedParts, ...(saved.ownedParts || {}) }
    merged.equipped = { ...base.equipped, ...(saved.equipped || {}) }
    for (const car of CARS) {
      merged.equipped[car.id] = { ...emptySlots(), ...(merged.equipped[car.id] || {}) }
    }
    return merged
  } catch {
    return fresh()
  }
}

export const state = reactive(load())

watch(state, () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch { /* almacenamiento no disponible */ }
}, { deep: true })

export function resetProgress() {
  localStorage.removeItem(KEY)
  Object.assign(state, fresh())
}

export function carById(id) {
  return CARS.find((c) => c.id === id)
}

export function activeCar() {
  return carById(state.activeCar)
}

export function ownsCar(id) {
  return state.ownedCars.includes(id)
}

export function buyCar(car) {
  if (ownsCar(car.id) || state.money < car.price) return false
  state.money -= car.price
  state.ownedCars.push(car.id)
  if (!state.equipped[car.id]) state.equipped[car.id] = emptySlots()
  state.activeCar = car.id
  return true
}

export function ownsPart(cat, tier) {
  return (state.ownedParts[cat] || []).includes(tier)
}

export function buyPart(cat, tier) {
  const item = PARTS[cat].items[tier]
  if (!item || ownsPart(cat, tier) || state.money < item.price) return false
  state.money -= item.price
  state.ownedParts[cat].push(tier)
  state.ownedParts[cat].sort((a, b) => a - b)
  return true
}

export function equipPart(cat, tier) {
  if (tier !== null && !ownsPart(cat, tier)) return false
  if (!state.equipped[state.activeCar]) state.equipped[state.activeCar] = emptySlots()
  state.equipped[state.activeCar][cat] = tier
  return true
}

// Niveles efectivos (1..6) de cada mejora equipada en un coche.
export function equippedLevels(carId) {
  const levels = {}
  const slots = state.equipped[carId] || {}
  for (const k of PART_KEYS) {
    levels[k] = slots[k] === null || slots[k] === undefined ? 0 : slots[k] + 1
  }
  return levels
}

function applyBonuses(base, levels) {
  const out = { ...base }
  for (const k of PART_KEYS) {
    const lvl = levels[k] || 0
    if (!lvl) continue
    const bonus = PART_BONUS[k]
    for (const stat of Object.keys(bonus)) {
      out[stat] = (out[stat] || 0) + bonus[stat] * lvl
    }
  }
  for (const stat of Object.keys(out)) out[stat] = Math.round(out[stat] * 10) / 10
  return out
}

export function carStats(carId) {
  const car = carById(carId)
  if (!car) return { speed: 40, accel: 40, handling: 40, brakes: 40 }
  return applyBonuses(car.stats, equippedLevels(carId))
}

export function performance(stats) {
  return Math.round(stats.speed + stats.accel + stats.handling + stats.brakes)
}

// Rendimiento del bot según la ruleta (tiers 0..5 por sección).
export function botStats(bot, tiers) {
  const car = botCar(bot)
  const levels = {}
  for (const k of PART_KEYS) levels[k] = (tiers?.[k] ?? 0) + 1
  const stats = applyBonuses(car.stats, levels)
  const maxSpeed = (MAX_SPEED_BASE + stats.speed * MAX_SPEED_PER_STAT) * bot.handicap
  return { ...stats, car, maxSpeed }
}

export function playerMaxSpeed(stats) {
  return MAX_SPEED_BASE + stats.speed * MAX_SPEED_PER_STAT
}

export function randomTiers() {
  const tiers = {}
  for (const k of PART_KEYS) tiers[k] = Math.floor(Math.random() * 6)
  return tiers
}

export function resolveCircuit(circuit) {
  if (!circuit || circuit.random) return CIRCUITS[Math.floor(Math.random() * CIRCUITS.length)]
  return circuit
}

export function finishCareer(botId, won) {
  state.races++
  const key = String(botId)
  const bot = BOTS.find((b) => b.id === botId)
  if (!won) {
    state.streak[key] = 0
    return { won: false, reward: 0, streak: 0, bonus: false }
  }
  state.wins++
  const streak = (state.streak[key] || 0) + 1
  state.streak[key] = streak
  const bonus = streak >= 3
  const reward = Math.round(bot.reward * (bonus ? 1.2 : 1))
  state.money += reward
  return { won: true, reward, streak, bonus }
}
