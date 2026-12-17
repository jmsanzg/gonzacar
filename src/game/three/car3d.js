// Coche 3D procedural con materiales PBR, cristales, pilotos y ruedas animables.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { makePlateTexture } from './assets3d'

function roundBox(w, h, d, radius = 0.08) {
  const r = Math.min(radius, Math.min(w, h, d) * 0.45)
  return new RoundedBoxGeometry(w, h, d, 3, r)
}

function mesh(geo, mat, cast = true) {
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = cast
  m.receiveShadow = true
  return m
}

// Cabina troncopiramidal: base ancha, techo estrecho y ventanas inclinadas.
function taperedBox(wBottom, wTop, height, dBottom, dTop, zCenter = 0) {
  const wb = wBottom / 2
  const wt = wTop / 2
  const db = dBottom / 2
  const dt = dTop / 2
  const verts = [
    -wb, 0, zCenter - db, wb, 0, zCenter - db, wb, 0, zCenter + db, -wb, 0, zCenter + db,
    -wt, height, zCenter - dt, wt, height, zCenter - dt, wt, height, zCenter + dt, -wt, height, zCenter + dt,
  ]
  const idx = [
    0, 2, 1, 0, 3, 2,
    4, 5, 6, 4, 6, 7,
    0, 1, 5, 0, 5, 4,
    1, 2, 6, 1, 6, 5,
    2, 3, 7, 2, 7, 6,
    3, 0, 4, 3, 4, 7,
  ]
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

export function createCar(car, opts = {}) {
  const group = new THREE.Group()
  const body = new THREE.Group()
  group.add(body)

  const night = !!opts.night
  const paint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(car.color),
    metalness: 0.55,
    roughness: 0.24,
    clearcoat: 1,
    clearcoatRoughness: 0.07,
    envMapIntensity: 1.1,
    side: THREE.DoubleSide,
  })
  const accent = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(car.color2 || '#111318'),
    metalness: 0.5,
    roughness: 0.35,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
    envMapIntensity: 0.9,
    side: THREE.DoubleSide,
  })
  const dark = new THREE.MeshStandardMaterial({ color: 0x0a0b0d, metalness: 0.35, roughness: 0.6 })
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x060a10,
    metalness: 0.2,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    transparent: false,
    envMapIntensity: 0.3,
    side: THREE.DoubleSide,
  })
  const chrome = new THREE.MeshStandardMaterial({ color: 0x9aa2aa, metalness: 0.85, roughness: 0.3, envMapIntensity: 0.5 })
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.95, metalness: 0 })
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x8f979f, metalness: 0.9, roughness: 0.28 })
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xcc1406,
    emissive: 0xd90c00,
    emissiveIntensity: night ? 1.5 : 0.55,
    roughness: 0.25,
  })
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfff6dd,
    emissive: 0xfff2cc,
    emissiveIntensity: night ? 3 : 0.6,
    roughness: 0.2,
  })

  // chasis y faldones
  const chassis = mesh(roundBox(1.98, 0.52, 4.15, 0.16), paint)
  chassis.position.y = 0.67
  body.add(chassis)

  const skirt = mesh(roundBox(2.02, 0.16, 4.05, 0.06), dark)
  skirt.position.y = 0.4
  body.add(skirt)

  const hood = mesh(roundBox(1.68, 0.12, 1.25, 0.07), paint)
  hood.position.set(0, 0.9, 1.43)
  body.add(hood)

  const trunk = mesh(roundBox(1.72, 0.12, 0.92, 0.07), paint)
  trunk.position.set(0, 0.92, -1.52)
  body.add(trunk)

  const cabin = mesh(taperedBox(1.64, 1.54, 0.52, 2.28, 1.5, -0.14), paint)
  cabin.position.y = 0.84
  body.add(cabin)

  const roof = mesh(roundBox(1.34, 0.05, 1.5, 0.025), paint)
  roof.position.set(0, 1.38, -0.16)
  body.add(roof)

  // cristales
  const rearGlass = mesh(new THREE.PlaneGeometry(1.36, 0.56), glass, false)
  rearGlass.position.set(0, 1.1, -1.135)
  rearGlass.rotation.x = 0.66
  body.add(rearGlass)

  const frontGlass = mesh(new THREE.PlaneGeometry(1.38, 0.5), glass, false)
  frontGlass.position.set(0, 1.11, 0.86)
  frontGlass.rotation.x = -0.5
  body.add(frontGlass)

  for (const side of [-1, 1]) {
    const pane = mesh(new THREE.PlaneGeometry(1.52, 0.32), glass, false)
    pane.position.set(side * 0.83, 1.13, -0.14)
    pane.rotation.y = side * Math.PI / 2
    body.add(pane)
  }

  // paragolpes
  const frontBumper = mesh(roundBox(1.98, 0.34, 0.38, 0.1), paint)
  frontBumper.position.set(0, 0.55, 2.03)
  body.add(frontBumper)

  const rearBumper = mesh(roundBox(1.98, 0.36, 0.4, 0.1), paint)
  rearBumper.position.set(0, 0.56, -2.04)
  body.add(rearBumper)

  const diffuser = mesh(roundBox(1.8, 0.14, 0.34, 0.04), dark)
  diffuser.position.set(0, 0.35, -2.08)
  body.add(diffuser)

  // pilotos
  const brakeLights = []
  const rearPanel = mesh(new THREE.BoxGeometry(1.5, 0.23, 0.06), dark, false)
  rearPanel.position.set(0, 0.83, -2.06)
  body.add(rearPanel)
  for (const side of [-1, 1]) {
    const tail = mesh(new THREE.BoxGeometry(0.6, 0.15, 0.06), tailMat, false)
    tail.position.set(side * 0.62, 0.84, -2.095)
    body.add(tail)
    brakeLights.push(tail)

    const head = mesh(new THREE.BoxGeometry(0.5, 0.11, 0.05), headMat, false)
    head.position.set(side * 0.64, 0.84, 2.21)
    body.add(head)
  }

  // tira central de pilotos
  const tailBar = mesh(new THREE.BoxGeometry(0.5, 0.035, 0.04), tailMat, false)
  tailBar.position.set(0, 0.84, -2.1)
  body.add(tailBar)

  // escapes
  for (const side of [-1, 1]) {
    const pipe = mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.32, 12),
      new THREE.MeshStandardMaterial({ color: 0x6f767e, metalness: 0.6, roughness: 0.55 }))
    pipe.rotation.x = Math.PI / 2
    pipe.position.set(side * 0.38, 0.4, -2.2)
    body.add(pipe)
  }

  // aletas del difusor
  for (const x of [-0.62, -0.2, 0.2, 0.62]) {
    const fin = mesh(new THREE.BoxGeometry(0.05, 0.12, 0.26), dark)
    fin.position.set(x, 0.34, -2.06)
    body.add(fin)
  }

  // espejos
  for (const side of [-1, 1]) {
    const mirror = mesh(roundBox(0.24, 0.1, 0.14, 0.04), paint)
    mirror.position.set(side * 0.98, 1.09, 0.36)
    body.add(mirror)
  }

  // alerón
  if (car.style === 'sports' || car.style === 'hyper') {
    const wing = mesh(roundBox(1.55, 0.06, 0.36, 0.03), accent)
    wing.position.set(0, 1.36, -1.88)
    body.add(wing)
    for (const side of [-1, 1]) {
      const support = mesh(roundBox(0.07, 0.26, 0.12, 0.02), accent)
      support.position.set(side * 0.55, 1.22, -1.88)
      body.add(support)
    }
  }

  // matrícula
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.24),
    new THREE.MeshBasicMaterial({ map: makePlateTexture(), toneMapped: false }),
  )
  plate.position.set(0, 0.62, -2.245)
  plate.rotation.y = Math.PI
  body.add(plate)

  // llantas y detalle de las ruedas
  const wheelRadius = 0.38
  const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.34, 24)
  wheelGeo.rotateZ(Math.PI / 2)
  const rimGeo = new THREE.CylinderGeometry(0.235, 0.235, 0.355, 20)
  rimGeo.rotateZ(Math.PI / 2)
  const hubGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.37, 12)
  hubGeo.rotateZ(Math.PI / 2)
  const wheels = []
  for (const [x, z, isFront] of [
    [-0.95, 1.4, true],
    [0.95, 1.4, true],
    [-0.95, -1.4, false],
    [0.95, -1.4, false],
  ]) {
    const steerGroup = new THREE.Group()
    steerGroup.position.set(x, wheelRadius, z)

    const spinGroup = new THREE.Group()
    const tire = mesh(wheelGeo, tireMat)
    const rim = mesh(rimGeo, rimMat)
    const hub = mesh(hubGeo, chrome)
    spinGroup.add(tire, rim, hub)

    steerGroup.add(spinGroup)
    group.add(steerGroup)
    wheels.push({ steerGroup, spinGroup, isFront, spin: 0 })
  }

  // un poco de luz de matrícula / faros para la noche
  if (night && opts.player) {
    const target = new THREE.Object3D()
    target.position.set(0, 0.4, 26)
    group.add(target)
    for (const side of [-1, 1]) {
      const spot = new THREE.SpotLight(0xfff1cf, 45, 55, 0.55, 0.55, 1.2)
      spot.position.set(side * 0.62, 0.78, 1.9)
      spot.target = target
      group.add(spot)
    }
  }

  body.position.y = 0
  group.userData = {
    body,
    wheels,
    brakeLights,
    tailMat,
    headMat,
    paint,
    brakeIntensity: night ? 1.5 : 0.55,
  }
  return group
}
