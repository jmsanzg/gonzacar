// Texturas procedurales para la escena 3D (asfalto, hierba, pianos, cielo, etc.)
import * as THREE from 'three'

function makeCanvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

function rngFrom(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hash(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function toTexture(canvas, { srgb = true, repeat = true, anisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas)
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
  }
  tex.anisotropy = anisotropy
  tex.needsUpdate = true
  return tex
}

export function makeAsphaltTexture() {
  const c = makeCanvas(512, 512)
  const ctx = c.getContext('2d')
  const rnd = rngFrom(1337)

  ctx.fillStyle = '#54565a'
  ctx.fillRect(0, 0, 512, 512)

  // grano del asfalto
  for (let i = 0; i < 16000; i++) {
    const x = rnd() * 512
    const y = rnd() * 512
    const g = 60 + rnd() * 90
    ctx.fillStyle = `rgba(${g},${g},${g},${0.06 + rnd() * 0.16})`
    ctx.fillRect(x, y, 1 + rnd() * 2, 1 + rnd() * 2)
  }

  // vetas de desgaste en los carriles
  for (const x of [85, 256, 427]) {
    const grad = ctx.createLinearGradient(x - 42, 0, x + 42, 0)
    grad.addColorStop(0, 'rgba(20,20,22,0)')
    grad.addColorStop(0.5, 'rgba(20,20,22,0.22)')
    grad.addColorStop(1, 'rgba(20,20,22,0)')
    ctx.fillStyle = grad
    ctx.fillRect(x - 42, 0, 84, 512)
  }

  // grietas
  ctx.strokeStyle = 'rgba(22,22,24,0.5)'
  for (let i = 0; i < 14; i++) {
    ctx.lineWidth = 0.6 + rnd() * 1.4
    ctx.beginPath()
    let x = rnd() * 512
    let y = rnd() * 512
    ctx.moveTo(x, y)
    for (let j = 0; j < 4; j++) {
      x += (rnd() - 0.5) * 36
      y += rnd() * 26
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }

  // líneas laterales continuas
  ctx.fillStyle = 'rgba(228,228,220,0.92)'
  ctx.fillRect(8, 0, 7, 512)
  ctx.fillRect(497, 0, 7, 512)

  // líneas discontinuas de los carriles
  for (const x of [168, 336]) {
    for (let y = 0; y < 512; y += 96) {
      ctx.fillStyle = 'rgba(232,232,224,0.9)'
      ctx.fillRect(x, y + 4, 6, 58)
    }
  }

  // manchas y parches
  for (let i = 0; i < 20; i++) {
    ctx.fillStyle = `rgba(30,30,32,${0.05 + rnd() * 0.09})`
    ctx.beginPath()
    ctx.ellipse(rnd() * 512, rnd() * 512, 10 + rnd() * 40, 4 + rnd() * 18, rnd() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }

  return toTexture(c)
}

export function makeAsphaltBumpTexture() {
  const c = makeCanvas(256, 256)
  const ctx = c.getContext('2d')
  const rnd = rngFrom(4242)
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 9000; i++) {
    const g = 90 + rnd() * 70
    ctx.fillStyle = `rgba(${g},${g},${g},0.5)`
    ctx.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2)
  }
  return toTexture(c, { srgb: false })
}

export function makeGrassTexture(biome) {
  const c = makeCanvas(512, 512)
  const ctx = c.getContext('2d')
  const rnd = rngFrom(hash(biome.label + 'grass'))

  const g = ctx.createLinearGradient(0, 0, 512, 512)
  g.addColorStop(0, biome.grass1)
  g.addColorStop(1, biome.grass2)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 512)

  // manchas de terreno
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(0,0,0,${0.025 + rnd() * 0.05})`
    ctx.beginPath()
    ctx.ellipse(rnd() * 512, rnd() * 512, 8 + rnd() * 42, 5 + rnd() * 26, rnd() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }

  // briznas
  for (let i = 0; i < 12000; i++) {
    const x = rnd() * 512
    const y = rnd() * 512
    const light = rnd() > 0.5
    ctx.strokeStyle = light
      ? `rgba(255,255,255,${0.03 + rnd() * 0.05})`
      : `rgba(0,0,0,${0.03 + rnd() * 0.06})`
    ctx.lineWidth = 0.7
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + (rnd() - 0.5) * 3, y - 2 - rnd() * 5)
    ctx.stroke()
  }

  return toTexture(c)
}

export function makeCurbTexture() {
  const c = makeCanvas(64, 128)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#e6e6e2'
  ctx.fillRect(0, 0, 64, 128)
  ctx.fillStyle = '#d63a32'
  ctx.fillRect(0, 0, 64, 64)
  const rnd = rngFrom(99)
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = `rgba(0,0,0,${rnd() * 0.12})`
    ctx.fillRect(rnd() * 64, rnd() * 128, 1, 1)
  }
  return toTexture(c)
}

export function makeCheckerTexture() {
  const c = makeCanvas(256, 64)
  const ctx = c.getContext('2d')
  const size = 32
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 ? '#111' : '#eee'
      ctx.fillRect(x * size, y * size, size, size)
    }
  }
  return toTexture(c)
}

export function makeBillboardTexture(variant = 0) {
  const c = makeCanvas(512, 256)
  const ctx = c.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, 0, 256)
  g.addColorStop(0, '#0d141d')
  g.addColorStop(1, '#1b2733')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 256)
  ctx.strokeStyle = '#7cff3d'
  ctx.lineWidth = 10
  ctx.strokeRect(8, 8, 496, 240)
  ctx.save()
  ctx.shadowColor = '#7cff3d'
  ctx.shadowBlur = 24
  ctx.fillStyle = '#d8ffbf'
  ctx.font = 'bold 66px Arial'
  ctx.textAlign = 'center'
  ctx.fillText(variant ? 'TURBO' : 'GONZACAR', 256, 128)
  ctx.font = 'bold 30px Arial'
  ctx.fillStyle = '#ff5a4e'
  ctx.fillText('RACING CLUB', 256, 180)
  ctx.restore()
  return toTexture(c, { repeat: false })
}

export function makeBannerTexture() {
  const c = makeCanvas(512, 96)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#0c1119'
  ctx.fillRect(0, 0, 512, 96)
  ctx.strokeStyle = '#7cff3d'
  ctx.lineWidth = 6
  ctx.strokeRect(4, 4, 504, 88)
  ctx.fillStyle = '#eaf7e2'
  ctx.font = 'bold italic 54px Arial'
  ctx.textAlign = 'center'
  ctx.fillText('GONZACAR', 256, 66)
  return toTexture(c, { repeat: false })
}

export function makePlateTexture() {
  const c = makeCanvas(128, 64)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#e9edf2'
  ctx.fillRect(0, 0, 128, 64)
  ctx.strokeStyle = '#8a93a0'
  ctx.lineWidth = 3
  ctx.strokeRect(2, 2, 124, 60)
  ctx.fillStyle = '#1a2a55'
  ctx.font = 'bold 34px Arial'
  ctx.textAlign = 'center'
  ctx.fillText('GZ', 64, 45)
  return toTexture(c, { repeat: false })
}

export function makeSoftCircleTexture() {
  const c = makeCanvas(64, 64)
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.45, 'rgba(255,255,255,0.55)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return toTexture(c, { repeat: false })
}

export function makeCloudTexture() {
  const c = makeCanvas(256, 128)
  const ctx = c.getContext('2d')
  const rnd = rngFrom(77)
  for (let i = 0; i < 18; i++) {
    const x = 40 + rnd() * 176
    const y = 45 + rnd() * 45
    const r = 18 + rnd() * 34
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, 'rgba(255,255,255,0.5)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 128)
  }
  return toTexture(c, { repeat: false })
}

export function makeEnvTexture(biome) {
  const c = makeCanvas(1024, 512)
  const ctx = c.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, 0, 512)
  g.addColorStop(0, biome.skyTop)
  g.addColorStop(0.5, biome.skyBottom)
  g.addColorStop(0.52, biome.grass2)
  g.addColorStop(1, biome.grass1)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 1024, 512)

  const sun = ctx.createRadialGradient(700, 170, 0, 700, 170, 150)
  sun.addColorStop(0, biome.night ? 'rgba(200,220,255,0.95)' : biome.sun)
  sun.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = sun
  ctx.fillRect(0, 0, 1024, 512)

  const tex = new THREE.CanvasTexture(c)
  tex.mapping = THREE.EquirectangularReflectionMapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}
