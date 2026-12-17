// Catálogo del juego: coches, mejoras, bots y circuitos.

export const START_MONEY = 50000
export const TOTAL_LAPS = 3
export const MAX_SPEED_BASE = 40
export const MAX_SPEED_PER_STAT = 0.6

export const CARS = [
  { id: 'golf', name: 'Golf GTI', brand: 'Volkswagen', price: 8000, color: '#E8EAED', color2: '#15181D', model: 'golf', style: 'hatch', stats: { speed: 45, accel: 50, handling: 55, brakes: 50 } },
  { id: 'leon', name: 'Seat León', brand: 'Seat', price: 7500, color: '#E63946', color2: '#6d121a', style: 'hatch', stats: { speed: 42, accel: 52, handling: 58, brakes: 52 } },
  { id: 'bmw', name: 'BMW Serie 3', brand: 'BMW', price: 12000, color: '#3A86FF', color2: '#123a73', style: 'sedan', stats: { speed: 55, accel: 55, handling: 58, brakes: 58 } },
  { id: 'audi', name: 'Audi A3', brand: 'Audi', price: 9000, color: '#C9D1D9', color2: '#5b626b', style: 'hatch', stats: { speed: 50, accel: 55, handling: 60, brakes: 58 } },
  { id: 'megane', name: 'Mégane', brand: 'Renault', price: 6500, color: '#FFBE0B', color2: '#8a6200', style: 'hatch', stats: { speed: 40, accel: 50, handling: 60, brakes: 52 } },
  { id: 'scirocco', name: 'VW Scirocco', brand: 'Volkswagen', price: 11500, color: '#00D1B2', color2: '#005c4e', style: 'sports', stats: { speed: 52, accel: 54, handling: 62, brakes: 56 } },
  { id: 'supra', name: 'Supra MK4', brand: 'Toyota', price: 40000, color: '#FF7B00', color2: '#7a3600', style: 'sports', stats: { speed: 72, accel: 65, handling: 60, brakes: 60 } },
  { id: 'skyline', name: 'Skyline R34', brand: 'Nissan', price: 35000, color: '#4F7CFF', color2: '#c9d4ff', style: 'sports', stats: { speed: 75, accel: 70, handling: 72, brakes: 65 } },
  { id: 'm3', name: 'M3 E46', brand: 'BMW', price: 32000, color: '#E8EAED', color2: '#8a9099', style: 'sports', stats: { speed: 68, accel: 66, handling: 68, brakes: 64 } },
  { id: 'chiron', name: 'Bugatti Chiron', brand: 'Bugatti', price: 180000, color: '#1B3B8F', color2: '#0a1738', style: 'hyper', stats: { speed: 95, accel: 80, handling: 70, brakes: 80 } },
  { id: 'jesko', name: 'Jesko', brand: 'Koenigsegg', price: 250000, color: '#15171C', color2: '#8f1420', style: 'hyper', stats: { speed: 100, accel: 85, handling: 72, brakes: 82 } },
]

export const BOT_CARS = {
  gt3: { id: 'gt3', name: 'GT3 RS', brand: 'Porsche', color: '#D81E2C', color2: '#5c0a10', style: 'sports', stats: { speed: 88, accel: 82, handling: 80, brakes: 85 } },
}

export const PARTS = {
  engine: {
    key: 'engine', name: 'Motor', icon: '⚙️',
    items: [
      { name: 'Deportivo', price: 300 },
      { name: 'Mejorado', price: 600 },
      { name: 'Alta compresión', price: 1200 },
      { name: 'Potencia', price: 2500 },
      { name: 'Reforzado', price: 6000 },
      { name: 'Competición', price: 16000 },
    ],
  },
  turbo: {
    key: 'turbo', name: 'Turbo', icon: '🌀',
    items: [
      { name: 'Básico', price: 800 },
      { name: 'Kit Turbo', price: 4000 },
      { name: 'Doble Turbo', price: 18000 },
      { name: 'Supercargador', price: 21000 },
      { name: 'Competición', price: 40000 },
      { name: 'Sobrealimentación completa', price: 50000 },
    ],
  },
  transmission: {
    key: 'transmission', name: 'Transmisión', icon: '🔗',
    items: [
      { name: 'Embrague básico', price: 500 },
      { name: 'Deslizamiento limitado', price: 3000 },
      { name: 'Transmisión reforzada', price: 8000 },
      { name: 'Paddle shift', price: 18000 },
      { name: 'Deportiva', price: 35000 },
      { name: 'Profesional', price: 50000 },
    ],
  },
  exhaust: {
    key: 'exhaust', name: 'Escape', icon: '💨',
    items: [
      { name: 'Básico', price: 200 },
      { name: 'Acero', price: 500 },
      { name: 'Alto flujo', price: 1500 },
      { name: 'Titanio', price: 8000 },
      { name: 'Circuito', price: 25000 },
      { name: 'Campeonato', price: 45000 },
    ],
  },
  brakes: {
    key: 'brakes', name: 'Frenos', icon: '🛞',
    items: [
      { name: 'Pastillas', price: 200 },
      { name: 'Frenos trenzados', price: 1200 },
      { name: '6 pistones', price: 5000 },
      { name: 'Competición', price: 12000 },
      { name: 'Pista', price: 25000 },
      { name: 'Carreras', price: 35000 },
    ],
  },
  suspension: {
    key: 'suspension', name: 'Suspensión', icon: '🔧',
    items: [
      { name: 'Muelles', price: 300 },
      { name: 'Estabilizador', price: 1500 },
      { name: 'Amortiguadores', price: 6000 },
      { name: 'Competición', price: 12000 },
      { name: 'Kit', price: 25000 },
      { name: 'Suspensión completa', price: 40000 },
    ],
  },
}

export const PART_KEYS = Object.keys(PARTS)

// Puntos que aporta cada nivel de mejora a las estadísticas del coche.
export const PART_BONUS = {
  engine: { speed: 1.2, accel: 1.6 },
  turbo: { speed: 1.6, accel: 2.0 },
  transmission: { speed: 0.3, accel: 2.2 },
  exhaust: { speed: 1.0, accel: 0.6 },
  brakes: { brakes: 3.0, handling: 0.4 },
  suspension: { handling: 3.0, brakes: 0.8 },
}

export const BOTS = [
  { id: 1, name: 'Bot 1', carId: 'golf', carName: 'Golf GTI', reward: 2000, handicap: 0.86, stars: 1 },
  { id: 2, name: 'Bot 2', carId: 'm3', carName: 'M3 E46', reward: 4000, handicap: 0.90, stars: 2 },
  { id: 3, name: 'Bot 3', carId: 'skyline', carName: 'Skyline R34', reward: 7000, handicap: 0.94, stars: 3 },
  { id: 4, name: 'Bot 4', carId: 'gt3', carName: 'GT3 RS', reward: 12000, handicap: 0.97, stars: 4 },
  { id: 5, name: 'Bot 5', carId: 'jesko', carName: 'Jesko', reward: 15000, handicap: 1.0, stars: 5 },
]

export function botCar(bot) {
  return CARS.find((c) => c.id === bot.carId) || BOT_CARS[bot.carId]
}

export const BIOMES = {
  meadow: {
    label: 'Pradera',
    skyTop: '#1c4f8f', skyBottom: '#cfe9ff', sun: '#fff3b0',
    grass1: '#2f7a37', grass2: '#2a6d31',
    road1: '#5f5f63', road2: '#5a5a5e',
    rumble1: '#f4f4f4', rumble2: '#d93b3b',
    lane: '#f5f5f5', fog: '#cfe9ff',
    mountain1: '#6d8fa8', mountain2: '#456880',
    scenery: ['tree', 'tree', 'tree', 'rock', 'billboard'],
    mountains: 'hills',
  },
  desert: {
    label: 'Desierto',
    skyTop: '#2b5a8a', skyBottom: '#ffd9a0', sun: '#fff0c0',
    grass1: '#c9a86a', grass2: '#c2a064',
    road1: '#6b6660', road2: '#66615b',
    rumble1: '#f5f0e6', rumble2: '#c47a2c',
    lane: '#fff6e8', fog: '#ffd9a0',
    mountain1: '#c79a5e', mountain2: '#a87c46',
    scenery: ['cactus', 'rock', 'cactus', 'billboard'],
    mountains: 'dunes',
  },
  coast: {
    label: 'Costa',
    skyTop: '#1f7bb8', skyBottom: '#d6f3ff', sun: '#fff6c9',
    grass1: '#3ea38f', grass2: '#389787',
    road1: '#606468', road2: '#5b5f63',
    rumble1: '#f4f4f4', rumble2: '#2f7fd6',
    lane: '#ffffff', fog: '#d6f3ff',
    mountain1: '#5f9bb4', mountain2: '#3d7288',
    scenery: ['palm', 'rock', 'palm', 'billboard'],
    mountains: 'hills',
  },
  alpine: {
    label: 'Alpino',
    skyTop: '#254b7a', skyBottom: '#e8f4ff', sun: '#ffffff',
    grass1: '#dfe8ea', grass2: '#cfdadd',
    road1: '#575b60', road2: '#52565b',
    rumble1: '#ffffff', rumble2: '#3f6fae',
    lane: '#ffffff', fog: '#e8f4ff',
    mountain1: '#8aa6bd', mountain2: '#5d7d99',
    scenery: ['pine', 'pine', 'pine', 'rock', 'billboard'],
    mountains: 'peaks',
  },
  night: {
    label: 'Nocturno',
    skyTop: '#04050d', skyBottom: '#1b2350', sun: '#a7c7ff',
    grass1: '#16241f', grass2: '#13201b',
    road1: '#3b3d44', road2: '#37393f',
    rumble1: '#e9e9e9', rumble2: '#2354a8',
    lane: '#dfe6ff', fog: '#1b2350',
    mountain1: '#111a2e', mountain2: '#0a1020',
    scenery: ['city', 'tree', 'billboard', 'city'],
    mountains: 'city',
    night: true,
  },
  autumn: {
    label: 'Otoño',
    skyTop: '#3a4f86', skyBottom: '#ffd9b0', sun: '#ffe1a8',
    grass1: '#7a5a2e', grass2: '#6f5128',
    road1: '#5e5c5a', road2: '#595755',
    rumble1: '#f4f0e8', rumble2: '#b34d1f',
    lane: '#fff4e6', fog: '#ffd9b0',
    mountain1: '#8f6f52', mountain2: '#6b4f39',
    scenery: ['tree', 'tree', 'rock', 'billboard'],
    mountains: 'hills',
  },
}

const CIRCUIT_DATA = [
  ['Costa Brava', 'coast'],
  ['Sierra Nevada', 'alpine'],
  ['Desierto Rojo', 'desert'],
  ['Bosque Negro', 'meadow'],
  ['Circuito Urbano', 'night'],
  ['Otoño Salvaje', 'autumn'],
  ['Bahía Azul', 'coast'],
  ['Puertos de Montaña', 'alpine'],
  ['Dunas de Fuego', 'desert'],
  ['Valle Verde', 'meadow'],
  ['Neón Nocturno', 'night'],
  ['Hojas Rojas', 'autumn'],
  ['Acantilados', 'coast'],
  ['Col du Turini', 'alpine'],
  ['Ruta 66', 'desert'],
  ['Lago Esmeralda', 'meadow'],
  ['Metrópolis', 'night'],
  ['Castañares', 'autumn'],
  ['Isla Palmeira', 'coast'],
  ['Cumbre Blanca', 'alpine'],
  ['Cañón Seco', 'desert'],
  ['Pradera Norte', 'meadow'],
  ['Tokio Drift', 'night'],
  ['Vendimia', 'autumn'],
]

export const CIRCUITS = CIRCUIT_DATA.map(([name, biome], i) => ({
  id: i + 1,
  name,
  biome,
  seed: 1337 + i * 7919,
}))

export const CIRCUIT_RANDOM = { id: 0, name: 'Aleatorio', biome: 'meadow', seed: 0, random: true }

export function money(n) {
  const value = Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return value + ' €'
}

export function shortMoney(n) {
  if (n >= 1000) {
    const k = n / 1000
    return (Number.isInteger(k) ? k : k.toFixed(1).replace('.', ',')) + 'K'
  }
  return n + ' €'
}
