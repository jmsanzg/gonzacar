// Motor de carreras 3D con Three.js: coche, circuito, cámara con inercia,
// partículas, audio y postproceso.
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { createTrack } from './track3d'
import { createCar } from './car3d'
import { loadCarModels, createCarFromModel } from './carAssets'
import { RaceAudio } from './audio'
import { makeSoftCircleTexture } from './assets3d'
import { MAX_SPEED_BASE, MAX_SPEED_PER_STAT, TOTAL_LAPS } from '../catalog'

const CAR_LENGTH = 4.4
const WHEEL_RADIUS = 0.37
const DUST_COLORS = {
  meadow: '#8a8f6a',
  desert: '#c9a86a',
  coast: '#8fa08a',
  alpine: '#dfe8ea',
  night: '#6b7280',
  autumn: '#8a6a44',
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v))
}

function wrapDelta(d, length) {
  let v = d % length
  if (v > length / 2) v -= length
  if (v < -length / 2) v += length
  return v
}

export class Racer3D {
  constructor(opts) {
    this.opts = opts
    this.width = opts.width
    this.height = opts.height
    this.circuit = opts.circuit
    this.playerStats = opts.playerStats
    this.playerCarDef = opts.playerCar
    this.rivalConfig = opts.rival || null
    this.controls = opts.controls
    this.quality = opts.quality || 'high'
    this.low = this.quality === 'low'
    this.totalLaps = TOTAL_LAPS
    this.onUpdate = opts.onUpdate || (() => {})
    this.onFinish = opts.onFinish || (() => {})
    this.trafficCars = opts.trafficCars || []
    this.trafficAreBots = !!opts.trafficAreBots

    this.maxSpeed = MAX_SPEED_BASE + this.playerStats.speed * MAX_SPEED_PER_STAT
    this.accelRate = this.maxSpeed * (0.07 + this.playerStats.accel * 0.0011)
    this.brakeRate = this.maxSpeed * (0.1 + this.playerStats.brakes * 0.0015)
    this.grip = 1.25 - this.playerStats.handling * 0.003

    this.position = 0
    this.x = 0
    this.vx = 0
    this.speed = 0
    this.steer = 0
    this.startOffset = 9
    this.raceDistance = 0
    this.crossedStart = false
    this.state = 'countdown'
    this.countdown = 3
    this.goTimer = 0
    this.raceTime = 0
    this.lap = 0
    this.lapStart = 0
    this.lastLap = 0
    this.finished = false
    this.hitCooldown = 0
    this.shake = 0
    this.isThrottle = false
    this.isBraking = false
    this.offroad = false
    this.cars = []
    this.keys = new Set()
    this.lastReport = 0
    this.destroyed = false
    this.frameScratch = { p: new THREE.Vector3(), t: new THREE.Vector3(), r: new THREE.Vector3() }

    this.onKeyDown = (e) => {
      this.audio?.ensure()
      if (this.matchKey(e.code)) {
        this.keys.add(e.code)
        if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
      }
    }
    this.onKeyUp = (e) => this.keys.delete(e.code)
    this.onBlur = () => this.keys.clear()
    this.tick = this.tick.bind(this)
  }

  matchKey(code) {
    const c = this.controls
    return code === c.left || code === c.right || code === c.up || code === c.down
  }

  async init(container) {
    this.container = container
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.low ? 1.2 : 1.6))
    this.renderer.setSize(this.width, this.height)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    container.appendChild(this.renderer.domElement)

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(64, this.width / this.height, 0.25, 5200)
    this.track = createTrack(this.circuit, this.scene, this.renderer, this.quality)
    this.buildMinimap()
    this.renderer.toneMappingExposure = this.track.biome.night ? 1.28 : 1.05

    try {
      await loadCarModels()
      this.modelsReady = true
    } catch (err) {
      this.modelsReady = false
      console.warn('No se pudieron cargar los coches GLTF; usando modelos procedurales.', err)
    }

    // todos los coches arrancan detrás de la línea de meta
    this.position = (this.track.length - this.startOffset + this.track.length) % this.track.length
    this.raceDistance = 0
    this.crossedStart = false

    this.buildCars()
    this.buildDust()
    this.setupCamera()
    this.setupPost()
    this.audio = new RaceAudio()
    this.audio.ensure()
    this.lastLight = null

    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    window.addEventListener('blur', this.onBlur)
    this.renderer.domElement.addEventListener('pointerdown', this.onPointer = () => this.audio.ensure())
    window.addEventListener('resize', this.onResize = () => this.resize())

    this.clock = new THREE.Clock()
    this.updateCarTransforms(0, true)
    this.report(true)
    this.renderer.setAnimationLoop(this.tick)
  }

  buildMinimap() {
    const L = this.track.length
    const N = 180
    const pts = []
    let minX = Infinity
    let maxX = -Infinity
    let minZ = Infinity
    let maxZ = -Infinity
    for (let i = 0; i < N; i++) {
      const p = this.track.pointAt((i / N) * L)
      pts.push([p.x, p.z])
      minX = Math.min(minX, p.x)
      maxX = Math.max(maxX, p.x)
      minZ = Math.min(minZ, p.z)
      maxZ = Math.max(maxZ, p.z)
    }
    const spanX = Math.max(1, maxX - minX)
    const spanZ = Math.max(1, maxZ - minZ)
    const scale = 84 / Math.max(spanX, spanZ)
    const offX = (100 - spanX * scale) / 2
    const offY = (100 - spanZ * scale) / 2
    const norm = (x, z) => [offX + (x - minX) * scale, offY + (z - minZ) * scale]
    const path = pts.map(([x, z]) => norm(x, z))
    const start = norm(this.track.pointAt(0).x, this.track.pointAt(0).z)
    this.minimap = {
      minX, minZ, scale, offX, offY,
      points: path.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '),
      start: { x: start[0], y: start[1] },
    }
  }

  buildCars() {
    const night = this.track.biome.night
    const playerMesh = this.makeCar(this.playerCarDef, { night, player: true })
    this.scene.add(playerMesh)
    this.playerEntry = {
      mesh: playerMesh,
      s: this.position,
      x: -2.2,
      speed: 0,
      isPlayer: true,
      steerVisual: 0,
    }

    if (this.rivalConfig) {
      const mesh = this.makeCar(this.rivalConfig.car, { night })
      this.scene.add(mesh)
      this.cars.push({
        mesh,
        s: this.position,
        x: 2.4,
        targetX: 2.4,
        speed: 0,
        progress: 0,
        maxSpeed: this.rivalConfig.maxSpeed,
        baseSpeed: this.rivalConfig.maxSpeed,
        accelRate: this.rivalConfig.accel
          ? this.rivalConfig.maxSpeed * (0.06 + this.rivalConfig.accel * 0.001)
          : this.rivalConfig.maxSpeed * 0.11,
        isRival: true,
        isPrimary: true,
        name: this.rivalConfig.name,
        laneBias: 0.4,
        laneTimer: 3,
        seed: Math.random() * 10,
        steerVisual: 0,
      })
    }

    const lanes = [-3.6, 3.6, -4.0, 4.0, -3.8]
    const botGrid = this.rivalConfig ? [-2.4, -4.8, 4.8] : [-4.8, -2.4, 2.4]
    const botScales = this.rivalConfig ? [0.99, 0.96, 0.93] : [1.0, 0.96, 0.92]
    const baseBotSpeed = this.rivalConfig?.maxSpeed || this.maxSpeed
    for (let i = 0; i < this.trafficCars.length; i++) {
      const car = this.trafficCars[i]
      const mesh = this.makeCar(car, { night })
      this.scene.add(mesh)
      const cruise = 15 + Math.random() * 7
      const asBot = this.trafficAreBots
      const maxSpeed = asBot ? baseBotSpeed * botScales[i % botScales.length] : cruise
      const startX = asBot ? botGrid[i % botGrid.length] : lanes[i % lanes.length]
      this.cars.push({
        mesh,
        s: asBot ? this.position : (this.position - 13 - i * 11 + this.track.length) % this.track.length,
        x: startX,
        targetX: startX,
        speed: 0,
        progress: 0,
        maxSpeed,
        baseSpeed: maxSpeed,
        accelRate: asBot ? maxSpeed * 0.13 : undefined,
        isRival: asBot,
        isPrimary: false,
        name: car.name,
        laneBias: asBot ? (i - 1) * 1.1 : 0,
        laneTimer: 2 + Math.random() * 4,
        seed: Math.random() * 10,
        steerVisual: 0,
      })
    }
    this.updateCarTransforms(0, true)
  }

  makeCar(carDef, opts) {
    if (this.modelsReady) {
      const car = createCarFromModel(carDef, opts)
      if (car) return car
    }
    return createCar(carDef, opts)
  }

  buildDust() {
    const count = this.low ? 140 : 240
    const positions = new Float32Array(count * 3).fill(-1000)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const tex = makeSoftCircleTexture()
    const color = DUST_COLORS[this.track.biome.label === 'Desierto' ? 'desert' : this.circuit.biome] || '#9aa08a'
    const mat = new THREE.PointsMaterial({
      color: new THREE.Color(color),
      size: this.low ? 1.9 : 2.4,
      map: tex,
      transparent: true,
      opacity: this.track.biome.night ? 0.32 : 0.5,
      depthWrite: false,
      sizeAttenuation: true,
    })
    const points = new THREE.Points(geo, mat)
    points.frustumCulled = false
    this.scene.add(points)
    this.dust = {
      points,
      positions,
      vel: new Float32Array(count * 3),
      life: new Float32Array(count).fill(0),
      count,
      next: 0,
      acc: 0,
    }
  }

  setupCamera() {
    const p = this.track.pointAt(this.position, this.frameScratch.p)
    const t = this.track.tangentAt(this.position, this.frameScratch.t)
    const forward = new THREE.Vector3(t.x, 0, t.z).normalize()
    this.camOffset = new THREE.Vector3(-forward.x * 5.4, 2.2, -forward.z * 5.4)
    this.camPos = new THREE.Vector3(p.x + this.camOffset.x, p.y + this.camOffset.y, p.z + this.camOffset.z)
    this.camLook = new THREE.Vector3(p.x + forward.x * 8.2, p.y + 1.1, p.z + forward.z * 8.2)
    this.camera.position.copy(this.camPos)
    this.camera.lookAt(this.camLook)
  }

  setupPost() {
    if (this.low) return
    const composer = new EffectComposer(this.renderer)
    composer.setSize(this.width, this.height)
    composer.addPass(new RenderPass(this.scene, this.camera))
    const bloom = new UnrealBloomPass(new THREE.Vector2(this.width, this.height), 0.4, 0.45, 0.76)
    composer.addPass(bloom)
    composer.addPass(new OutputPass())
    this.composer = composer
  }

  resize() {
    if (!this.container) return
    const w = Math.max(320, this.container.clientWidth || this.width)
    const h = Math.max(240, this.container.clientHeight || this.height)
    if (w === this.width && h === this.height) return
    this.width = w
    this.height = h
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h)
    this.composer?.setSize(w, h)
  }

  tick() {
    if (this.destroyed) return
    const dt = Math.min(this.clock.getDelta(), 0.05)
    if (this.state === 'countdown') {
      const light = Math.max(0, Math.ceil(this.countdown))
      if (light !== this.lastLight) {
        this.lastLight = light
        if (light > 0) this.audio?.countdownBeep(light)
      }
      this.countdown -= dt
      if (this.countdown <= 0) {
        this.state = 'racing'
        this.goTimer = 0.9
        this.raceTime = 0
        this.lapStart = 0
        this.audio?.startGo()
      }
      this.isThrottle = false
      this.isBraking = false
    } else if (this.state === 'racing') {
      if (this.goTimer > 0) this.goTimer -= dt
      this.raceTime += dt
      this.updateCars(dt)
      this.updatePlayer(dt)
    } else if (this.state === 'finished') {
      this.speed = Math.max(0, this.speed - this.brakeRate * dt * 0.6)
      this.position = (this.position + this.speed * dt) % this.track.length
      this.isThrottle = false
      this.isBraking = true
    }

    this.updateCarTransforms(dt, false)
    this.updateCamera(dt)
    this.updateDust(dt)
    this.updateAudio()
    this.track.updateSun(this.playerEntry.mesh.position)
    if (this.composer) this.composer.render()
    else this.renderer.render(this.scene, this.camera)
    this.report()
  }

  updatePlayer(dt) {
    const c = this.controls
    const left = this.keys.has(c.left)
    const right = this.keys.has(c.right)
    const up = this.keys.has(c.up)
    const down = this.keys.has(c.down)
    this.isThrottle = up
    this.isBraking = down
    const speedPct = this.speed / this.maxSpeed

    if (up) this.speed += this.accelRate * dt
    else if (down) this.speed -= this.brakeRate * dt
    else this.speed -= this.maxSpeed * 0.16 * dt

    const targetSteer = (right ? 1 : 0) - (left ? 1 : 0)
    this.steer += (targetSteer - this.steer) * Math.min(1, dt * 7.5)

    const k = this.track.curvatureAt(this.position + 7)
    this.vx += this.steer * (11 + this.playerStats.handling * 0.06) * (0.25 + speedPct * 0.75) * dt
    this.vx += k * this.speed * this.speed * this.grip * dt
    this.vx *= Math.exp(-dt * (2.4 + this.playerStats.handling * 0.045))
    this.x += this.vx * dt

    this.offroad = Math.abs(this.x) > this.track.halfWidth
    if (this.offroad) this.speed = Math.min(this.speed, this.maxSpeed * 0.42)

    const limit = this.track.halfWidth + 1.7
    if (Math.abs(this.x) > limit) {
      if (Math.abs(this.vx) > 3) {
        this.shake = 0.6
        this.audio?.impact(0.35)
        this.spawnDustBurst(6)
      }
      this.x = Math.sign(this.x) * limit
      this.vx *= -0.28
      this.speed *= 0.86
    }

    this.speed = clamp(this.speed, 0, this.maxSpeed)

    const moved = this.speed * dt
    this.position = (this.position + moved) % this.track.length
    this.raceDistance += moved
    if (!this.crossedStart && this.raceDistance >= this.startOffset) {
      this.crossedStart = true
      this.lapStart = this.raceTime
    }

    const completed = Math.max(0, Math.floor((this.raceDistance - this.startOffset) / this.track.length))
    if (completed > this.lap) {
      this.lap = Math.min(completed, this.totalLaps)
      const now = this.raceTime
      this.lastLap = this.lapStart > 0 ? now - this.lapStart : now
      this.lapStart = now
      if (this.lap >= this.totalLaps && !this.finished) this.finish()
    }

    if (this.hitCooldown > 0) this.hitCooldown -= dt
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.2)

    this.checkCollisions()
  }

  checkCollisions() {
    if (this.hitCooldown > 0) return
    for (const car of this.cars) {
      const ds = wrapDelta(car.s - this.position, this.track.length)
      const lateral = Math.abs(car.x - this.x)
      if (Math.abs(ds) >= CAR_LENGTH || lateral >= 1.45) continue
      if (this.speed > car.speed) {
        this.speed = Math.min(this.speed, car.speed * 0.8)
        this.x += this.x >= car.x ? 0.5 : -0.5
        this.hitCooldown = 0.9
        this.shake = 0.55
        this.audio?.impact(0.8)
        this.spawnDustBurst(10)
        return
      }
      if (ds < 0) {
        car.speed = Math.max(0, this.speed * 0.65)
        this.x += this.x >= car.x ? 0.35 : -0.35
        this.hitCooldown = 0.8
        this.shake = 0.4
        return
      }
    }
  }

  updateCars(dt) {
    const L = this.track.length
    for (const car of this.cars) {
      if (car.isRival) {
        const wobble = 0.97 + 0.03 * Math.sin(this.raceTime * 0.7 + car.seed)
        const look = Math.max(40, car.speed * 2.6)
        const brake = car.accelRate * 1.6
        let target = car.maxSpeed
        const safeNow = Math.sqrt(13 / Math.max(0.00035, Math.abs(this.track.curvatureAt(car.s))))
        target = Math.min(target, safeNow)
        for (let d = 12; d <= look; d += 12) {
          const k = Math.abs(this.track.curvatureAt(car.s + d))
          const safe = Math.sqrt(13 / Math.max(0.00035, k))
          const allowed = Math.sqrt(safe * safe + 2 * brake * d)
          target = Math.min(target, allowed)
        }

        const kNear = this.track.curvatureAt(car.s + Math.max(25, car.speed * 0.8))
        const turn = Math.abs(kNear) < 0.0005 ? 0 : kNear
        let line = -Math.sign(turn) * 2.4 + (car.laneBias || 0)
        let block = Infinity

        for (const other of this.cars) {
          if (other === car) continue
          const ds = wrapDelta(other.s - car.s, L)
          if (ds > 1 && ds < 22 && Math.abs(other.x - line) < 2.0) {
            line += other.x > line ? -2.2 : 2.2
            block = Math.min(block, other.speed * 0.92)
          }
        }
        const playerDs = wrapDelta(this.position - car.s, L)
        if (playerDs > 1 && playerDs < 24 && Math.abs(this.x - line) < 2.0) {
          line += this.x > line ? -2.2 : 2.2
          block = Math.min(block, this.speed * 0.9)
        }

        car.targetX = clamp(line, -4.4, 4.4)
        target = Math.min(target, block) * wobble
        if (car.speed < target) car.speed = Math.min(target, car.speed + car.accelRate * dt)
        else car.speed = Math.max(target, car.speed - car.accelRate * 1.6 * dt)
      } else {
        const k = Math.abs(this.track.curvatureAt(car.s + 28))
        const safe = Math.sqrt(11.5 / Math.max(0.00035, k))
        const target = Math.min(car.baseSpeed, safe * 0.95)
        car.speed += (target - car.speed) * Math.min(1, dt * 0.8)
        car.laneTimer -= dt
        if (car.laneTimer <= 0) {
          car.laneTimer = 2.5 + Math.random() * 4
          car.targetX = clamp(car.targetX + (Math.random() - 0.5) * 3.5, -4.2, 4.2)
        }
      }

      const step = car.speed * dt
      car.s = (car.s + step) % L
      car.progress = (car.progress || 0) + step
      const prevX = car.x
      car.x += (car.targetX - car.x) * Math.min(1, dt * (car.isRival ? 1.5 : 0.7))
      car.steerVisual = (car.x - prevX) * 1.4
    }
  }

  updateCarTransforms(dt, snap) {
    this.playerEntry.s = this.position
    this.playerEntry.x = this.x
    this.playerEntry.speed = this.speed
    this.updateCar(this.playerEntry, dt, true, snap)
    for (const car of this.cars) this.updateCar(car, dt, false, snap)
  }

  updateCar(entry, dt, isPlayer, snap) {
    const { p, t, r } = this.frameScratch
    this.track.pointAt(entry.s, p)
    this.track.tangentAt(entry.s, t)
    r.set(-t.z, 0, t.x).normalize()

    const mesh = entry.mesh
    mesh.position.set(p.x + r.x * entry.x, p.y + 0.03, p.z + r.z * entry.x)
    const yaw = Math.atan2(t.x, t.z)
    mesh.rotation.y = yaw - (isPlayer ? this.steer * 0.028 : (entry.steerVisual || 0) * 0.03)

    const body = mesh.userData.body
    const speedPct = isPlayer ? this.speed / this.maxSpeed : entry.speed / (entry.maxSpeed || 1)
    const targetRoll = isPlayer ? -this.steer * 0.035 - this.vx * 0.005 : -(entry.steerVisual || 0) * 0.02
    const targetPitch = isPlayer ? (this.isBraking ? -0.022 : this.isThrottle ? 0.012 : 0) : 0
    const lerpK = snap ? 1 : Math.min(1, dt * 8)
    body.rotation.z += (targetRoll - body.rotation.z) * lerpK
    body.rotation.x += (targetPitch - body.rotation.x) * lerpK
    body.position.y = isPlayer ? Math.sin(performance.now() / 110) * 0.006 * speedPct : 0

    for (const w of mesh.userData.wheels) {
      const wheelSpeed = isPlayer ? this.speed : entry.speed
      w.spin += wheelSpeed * dt / WHEEL_RADIUS
      w.spinGroup.rotation.x = w.spin
      if (w.isFront) w.steerGroup.rotation.y = -(isPlayer ? this.steer : (entry.steerVisual || 0)) * 0.42
    }

    const tail = mesh.userData.tailMat
    const braking = isPlayer ? this.isBraking : false
    if (tail) tail.emissiveIntensity = braking ? 5 : mesh.userData.brakeIntensity

    mesh.updateMatrixWorld(true)
  }

  updateCamera(dt) {
    const player = this.playerEntry
    const mesh = player.mesh
    const forward = new THREE.Vector3(Math.sin(mesh.rotation.y), 0, Math.cos(mesh.rotation.y))
    const speedPct = this.speed / this.maxSpeed

    const desiredOffset = new THREE.Vector3(-forward.x * 5.4, 2.2, -forward.z * 5.4)
    this.camOffset.lerp(desiredOffset, 1 - Math.exp(-dt * 6))
    this.camPos.copy(mesh.position).add(this.camOffset)
    this.camLook.lerp(
      mesh.position.clone().addScaledVector(forward, 8.2).add(new THREE.Vector3(0, 1.1, 0)),
      1 - Math.exp(-dt * 8),
    )

    this.camera.position.copy(this.camPos)
    if (this.shake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake * 1.4
      this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.8
    }
    this.camera.lookAt(this.camLook)
    this.camera.rotateZ(-this.steer * 0.012)

    const targetFov = 62 + speedPct * 14 + (this.offroad ? 1.5 : 0)
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 3.5)
    this.camera.updateProjectionMatrix()
  }

  updateAudio() {
    if (!this.audio) return
    const speedPct = this.speed / this.maxSpeed
    const gearFloat = speedPct * 6
    const gear = clamp(Math.floor(gearFloat) + 1, 1, 6)
    const rpm = 0.2 + (gearFloat - Math.floor(gearFloat)) * 0.8
    this.audio.update({
      speedPct,
      gear,
      rpm,
      throttle: this.isThrottle,
      braking: this.isBraking,
      offroad: this.offroad,
      slip: Math.abs(this.vx) + (this.offroad ? 2 : 0),
    })
  }

  spawnDustBurst(n) {
    const mesh = this.playerEntry.mesh
    for (let i = 0; i < n; i++) this.spawnParticle(mesh, 1.6)
  }

  spawnParticle(mesh, spread = 0.7) {
    if (!this.dust) return
    const d = this.dust
    const i = d.next
    d.next = (d.next + 1) % d.count
    const side = Math.random() < 0.5 ? -1 : 1
    const local = new THREE.Vector3(side * 0.9, 0.12, -1.35)
    const wp = local.applyMatrix4(mesh.matrixWorld)
    d.positions[i * 3] = wp.x
    d.positions[i * 3 + 1] = wp.y
    d.positions[i * 3 + 2] = wp.z
    d.vel[i * 3] = (Math.random() - 0.5) * 2.2 * spread
    d.vel[i * 3 + 1] = 1 + Math.random() * 2.2
    d.vel[i * 3 + 2] = (Math.random() - 0.5) * 2.2 * spread + 1.5
    d.life[i] = 0.7 + Math.random() * 0.8
  }

  updateDust(dt) {
    const d = this.dust
    if (!d) return
    const mesh = this.playerEntry.mesh
    const speedPct = this.speed / this.maxSpeed
    const spawn = this.offroad && this.speed > 6
      ? 90
      : this.isBraking && this.speed > 24
        ? 35
        : 0
    d.acc += dt * spawn * (0.4 + speedPct)
    const n = Math.floor(d.acc)
    d.acc -= n
    for (let i = 0; i < n; i++) this.spawnParticle(mesh, this.offroad ? 1 : 0.35)
    for (let i = 0; i < d.count; i++) {
      if (d.life[i] <= 0) continue
      d.life[i] -= dt
      if (d.life[i] <= 0) {
        d.positions[i * 3 + 1] = -1000
        continue
      }
      d.positions[i * 3] += d.vel[i * 3] * dt
      d.positions[i * 3 + 1] += d.vel[i * 3 + 1] * dt
      d.positions[i * 3 + 2] += d.vel[i * 3 + 2] * dt
      d.vel[i * 3] *= 0.97
      d.vel[i * 3 + 1] -= 0.8 * dt
      d.vel[i * 3 + 2] *= 0.97
    }
    d.points.geometry.attributes.position.needsUpdate = true
  }

  get bots() {
    return this.cars.filter((c) => c.isRival)
  }

  get place() {
    const bots = this.bots
    if (!bots.length) return null
    return 1 + bots.filter((c) => c.progress > this.raceDistance).length
  }

  get field() {
    return 1 + this.bots.length
  }

  get standings() {
    const bots = this.bots
    if (!bots.length) return null
    const ahead = bots
      .filter((c) => c.progress > this.raceDistance)
      .sort((a, b) => a.progress - b.progress)
    const target = ahead[0] || bots.slice().sort((a, b) => b.progress - a.progress)[0]
    return { name: target.name || 'BOT', gap: target.progress - this.raceDistance }
  }

  finish() {
    this.finished = true
    this.state = 'finished'
    const won = this.bots.length ? this.place === 1 : true
    this.onFinish({
      won,
      place: this.place,
      field: this.field,
      time: this.raceTime,
      lastLap: this.lastLap,
      laps: this.lap,
      maxSpeed: this.maxSpeed,
    })
    this.report(true)
  }

  report(force = false) {
    const now = performance.now()
    if (!force && now - this.lastReport < 100) return
    this.lastReport = now
    const speedPct = this.speed / this.maxSpeed
    const gearFloat = speedPct * 6
    const m = this.minimap
    const norm = (obj) => ({
      x: m.offX + (obj.position.x - m.minX) * m.scale,
      y: m.offY + (obj.position.z - m.minZ) * m.scale,
    })
    const mapCars = [
      ...this.cars.map((c) => ({ ...norm(c.mesh), rival: c.isRival })),
      { ...norm(this.playerEntry.mesh), player: true },
    ]
    const standings = this.standings
    this.onUpdate({
      countdown: this.state === 'countdown' ? Math.max(0, Math.ceil(this.countdown)) : 0,
      go: this.goTimer > 0,
      speed: Math.round(this.speed * 3.6),
      lap: this.lap,
      totalLaps: this.totalLaps,
      time: this.raceTime,
      lastLap: this.lastLap,
      place: this.place,
      field: this.field,
      gap: standings?.gap ?? 0,
      rivalName: standings?.name || '',
      finished: this.finished,
      gear: clamp(Math.floor(gearFloat) + 1, 1, 6),
      rpm: Math.round((0.2 + (gearFloat - Math.floor(gearFloat)) * 0.8) * 100),
      mapCars,
    })
  }

  toggleMute() {
    this.audio.setMuted(!this.audio.muted)
    return this.audio.muted
  }

  destroy() {
    this.destroyed = true
    if (this.renderer) this.renderer.setAnimationLoop(null)
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    window.removeEventListener('blur', this.onBlur)
    window.removeEventListener('resize', this.onResize)
    if (this.onPointer) this.renderer?.domElement?.removeEventListener('pointerdown', this.onPointer)
    this.audio?.dispose()

    if (this.scene) {
      const textures = new Set()
      this.scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose()
        const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : []
        for (const mat of mats) {
          for (const key of Object.keys(mat)) {
            const value = mat[key]
            if (value && value.isTexture) textures.add(value)
          }
          mat.dispose()
        }
      })
      textures.forEach((tex) => tex.dispose())
      if (this.scene.environment) this.scene.environment.dispose()
      this.scene.clear()
    }

    if (this.renderer) {
      this.renderer.dispose()
      this.renderer.forceContextLoss?.()
      const canvas = this.renderer.domElement
      if (canvas?.parentNode) canvas.parentNode.removeChild(canvas)
      this.renderer = null
    }
    this.track = null
    this.composer = null
    this.scene = null
    this.dust = null
  }
}
