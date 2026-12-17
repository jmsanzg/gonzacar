// Circuito 3D: spline cerrada, asfalto, pianos, arcén, guardarraíles, decoración y cielo.
import * as THREE from 'three'
import { BIOMES } from '../catalog'
import {
  makeAsphaltTexture, makeAsphaltBumpTexture, makeGrassTexture, makeCurbTexture,
  makeCheckerTexture, makeBillboardTexture, makeBannerTexture,
  makeEnvTexture, makeCloudTexture,
} from './assets3d'

const HALF_WIDTH = 6.5
const SAMPLES = 900

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function makeCurve(circuit) {
  const rng = mulberry32(circuit.seed)
  const base = 300 + rng() * 100
  const p1 = rng() * Math.PI * 2
  const p2 = rng() * Math.PI * 2
  const p3 = rng() * Math.PI * 2
  const h1 = rng() * Math.PI * 2
  const h2 = rng() * Math.PI * 2
  const h3 = rng() * Math.PI * 2

  // Dos o tres "notches" radiales crean curvas cerradas de verdad.
  const dips = []
  const dipCount = 2 + Math.floor(rng() * 2)
  for (let i = 0; i < dipCount; i++) {
    dips.push({
      angle: rng() * Math.PI * 2,
      width: 0.18 + rng() * 0.08,
      depth: 0.08 + rng() * 0.06,
    })
  }
  const angleDiff = (a, b) => {
    let d = a - b
    while (d > Math.PI) d -= Math.PI * 2
    while (d < -Math.PI) d += Math.PI * 2
    return d
  }

  const points = []
  const count = 96
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2
    let r = base * (1 + 0.12 * Math.sin(3 * a + p1) + 0.06 * Math.sin(5 * a + p2) + 0.035 * Math.sin(7 * a + p3))
    for (const dip of dips) {
      r -= base * dip.depth * Math.exp(-Math.pow(angleDiff(a, dip.angle) / dip.width, 2))
    }
    const y = 6 + 5 * Math.sin(2 * a + h1) + 2.2 * Math.sin(3 * a + h2) + Math.sin(5 * a + h3)
    points.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r))
  }
  return new THREE.CatmullRomCurve3(points, true, 'catmullrom', 0.5)
}

function buildStrip(frames, length, inner, outer, uRepeat, vRepeat, lift) {
  const positions = []
  const uvs = []
  const indices = []
  const count = frames.length
  for (let i = 0; i < count; i++) {
    const f = frames[i]
    const s = (i / (count - 1)) * length
    const a = f.p.clone().addScaledVector(f.right, inner)
    const b = f.p.clone().addScaledVector(f.right, outer)
    positions.push(a.x, a.y + lift, a.z, b.x, b.y + lift, b.z)
    uvs.push(0, s / vRepeat, uRepeat, s / vRepeat)
    if (i < count - 1) {
      const n = i * 2
      indices.push(n, n + 2, n + 1, n + 1, n + 2, n + 3)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function buildGuardrail(frames, length, offset) {
  const positions = []
  const uvs = []
  const indices = []
  const count = frames.length
  for (let i = 0; i < count; i++) {
    const f = frames[i]
    const s = (i / (count - 1)) * length
    const p = f.p.clone().addScaledVector(f.right, offset)
    positions.push(p.x, p.y + 0.32, p.z, p.x, p.y + 1.0, p.z)
    uvs.push(0, s / 4, 1, s / 4)
    if (i < count - 1) {
      const n = i * 2
      indices.push(n, n + 2, n + 1, n + 1, n + 2, n + 3)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function terrainY(trackY, offAbs) {
  if (offAbs <= 26) return trackY
  const t = Math.min(1, (offAbs - 26) / 64)
  return trackY + (0 - trackY) * t
}

export function createTrack(circuit, scene, renderer, quality = 'high') {
  const low = quality === 'low'
  const biome = BIOMES[circuit.biome] || BIOMES.meadow
  const curve = makeCurve(circuit)
  const length = curve.getLength()
  const rng = mulberry32(circuit.seed ^ 0x55aa33)

  const root = new THREE.Group()
  root.name = 'track'
  scene.add(root)

  const frameScratch = { p: new THREE.Vector3(), t: new THREE.Vector3(), r: new THREE.Vector3() }

  const pointAt = (s, target = new THREE.Vector3()) => {
    const u = (((s % length) + length) % length) / length
    return curve.getPointAt(u, target)
  }
  const tangentAt = (s, target = new THREE.Vector3()) => {
    const u = (((s % length) + length) % length) / length
    return curve.getTangentAt(u, target).normalize()
  }
  const rightAt = (s, target = new THREE.Vector3()) => {
    const t = tangentAt(s, frameScratch.t)
    return target.set(-t.z, 0, t.x).normalize()
  }
  const curvatureAt = (s) => {
    const e = 4
    const a = tangentAt(s - e, frameScratch.t)
    const ax = a.x
    const az = a.z
    const b = tangentAt(s + e, frameScratch.t)
    let da = Math.atan2(b.x, b.z) - Math.atan2(ax, az)
    if (da > Math.PI) da -= Math.PI * 2
    if (da < -Math.PI) da += Math.PI * 2
    return da / (2 * e)
  }

  const frames = []
  const samples = low ? 600 : SAMPLES
  for (let i = 0; i <= samples; i++) {
    const u = i / samples
    const p = curve.getPointAt(u)
    const t = curve.getTangentAt(u).normalize()
    const right = new THREE.Vector3(-t.z, 0, t.x).normalize()
    frames.push({ p, t, right, u })
  }

  // ---- texturas ----
  const asphalt = makeAsphaltTexture()
  const bump = makeAsphaltBumpTexture()
  const grass = makeGrassTexture(biome)
  const curb = makeCurbTexture()

  // ---- asfalto ----
  const roadGeo = buildStrip(frames, length, -HALF_WIDTH, HALF_WIDTH, 1, 12, 0.035)
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphalt,
    bumpMap: bump,
    bumpScale: 0.045,
    roughness: 0.9,
    metalness: 0.03,
    color: 0xffffff,
    side: THREE.DoubleSide,
    envMapIntensity: 0.2,
  })
  const road = new THREE.Mesh(roadGeo, roadMat)
  road.receiveShadow = true
  root.add(road)

  // ---- pianos ----
  const curbMat = new THREE.MeshStandardMaterial({
    map: curb,
    roughness: 0.65,
    metalness: 0.05,
    side: THREE.DoubleSide,
    envMapIntensity: 0.4,
  })
  for (const side of [-1, 1]) {
    const g = buildStrip(frames, length, side * HALF_WIDTH, side * (HALF_WIDTH + 0.85), 1, 2, 0.06)
    const m = new THREE.Mesh(g, curbMat)
    m.receiveShadow = true
    root.add(m)
  }

  // ---- arcenes ----
  const shoulderMat = new THREE.MeshStandardMaterial({
    map: grass,
    roughness: 1,
    metalness: 0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.12,
  })
  for (const side of [-1, 1]) {
    const inner = side * (HALF_WIDTH + 0.85)
    const outer = side * (HALF_WIDTH + 26)
    const uRepeat = ((HALF_WIDTH + 26) - (HALF_WIDTH + 0.85)) / 8
    const g = buildStrip(frames, length, inner, outer, uRepeat, 8, -0.01)
    const m = new THREE.Mesh(g, shoulderMat)
    m.receiveShadow = true
    root.add(m)

    // talud exterior para conectar con el terreno
    const slopeGeo = buildStrip(frames, length, outer, side * (HALF_WIDTH + 90), uRepeat * 8, 8, -0.02)
    const pos = slopeGeo.attributes.position
    for (let i = 0; i < pos.count; i += 2) {
      pos.setY(i + 1, -0.4)
      pos.setY(i, pos.getY(i))
    }
    pos.needsUpdate = true
    slopeGeo.computeVertexNormals()
    const slope = new THREE.Mesh(slopeGeo, shoulderMat)
    root.add(slope)
  }

  // ---- suelo lejano ----
  const groundGeo = new THREE.CircleGeometry(6000, 48)
  const groundTex = grass.clone()
  groundTex.wrapS = THREE.RepeatWrapping
  groundTex.wrapT = THREE.RepeatWrapping
  groundTex.repeat.set(700, 700)
  groundTex.needsUpdate = true
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 1,
    metalness: 0,
    envMapIntensity: 0.1,
    color: new THREE.Color(biome.grass2).multiplyScalar(0.9),
  })
  const ground = new THREE.Mesh(groundGeo, groundMat)
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.6
  root.add(ground)

  // ---- guardarraíles ----
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xaab2ba,
    metalness: 0.9,
    roughness: 0.32,
    side: THREE.DoubleSide,
    envMapIntensity: 1,
  })
  const railOffset = HALF_WIDTH + 2.5
  for (const side of [-1, 1]) {
    const g = buildGuardrail(frames, length, side * railOffset)
    const m = new THREE.Mesh(g, railMat)
    m.castShadow = false
    root.add(m)
  }

  // postes
  const postGeo = new THREE.BoxGeometry(0.09, 1.0, 0.09)
  const postMat = new THREE.MeshStandardMaterial({ color: 0x4c545c, metalness: 0.7, roughness: 0.5 })
  const postStep = 7
  const postsPerSide = Math.floor(length / postStep)
  const posts = new THREE.InstancedMesh(postGeo, postMat, postsPerSide * 2)
  const dummy = new THREE.Object3D()
  let postIdx = 0
  for (const side of [-1, 1]) {
    for (let i = 0; i < postsPerSide; i++) {
      const s = (i / postsPerSide) * length
      const p = pointAt(s)
      const r = rightAt(s)
      dummy.position.copy(p).addScaledVector(r, side * railOffset)
      dummy.position.y += 0.5
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      posts.setMatrixAt(postIdx++, dummy.matrix)
    }
  }
  posts.instanceMatrix.needsUpdate = true
  root.add(posts)

  // ---- vegetación ----
  const treeStep = low ? 46 : 26
  const treeCount = Math.max(30, Math.floor(length / treeStep))
  const isPine = biome.label === 'Alpino'
  const isDesert = biome.label === 'Desierto'

  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 1.7, 6)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3523, roughness: 0.95 })
  const foliageGeo = isPine
    ? new THREE.ConeGeometry(1.35, 3.4, 7)
    : isDesert
      ? new THREE.CylinderGeometry(0.28, 0.36, 2.6, 7)
      : new THREE.IcosahedronGeometry(1.5, 1)
  const foliageMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(isDesert ? '#3f7a3a' : biome.night ? '#1b3a26' : biome.label === 'Otoño' ? '#b8541f' : '#2f7a37'),
    roughness: 0.95,
    flatShading: true,
    envMapIntensity: 0.2,
  })
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount)
  const foliage = new THREE.InstancedMesh(foliageGeo, foliageMat, treeCount)
  trunks.castShadow = !low
  foliage.castShadow = !low
  trunks.receiveShadow = true
  foliage.receiveShadow = true
  for (let i = 0; i < treeCount; i++) {
    const s = (i / treeCount) * length + rng() * 12
    const side = rng() < 0.5 ? -1 : 1
    const off = side * (HALF_WIDTH + 9 + rng() * 15)
    const p = pointAt(s)
    const r = rightAt(s)
    const y = terrainY(p.y, Math.abs(off))
    const scale = 0.75 + rng() * 1.05
    dummy.position.set(p.x + r.x * off, y + 0.8 * scale, p.z + r.z * off)
    dummy.rotation.set(0, rng() * Math.PI * 2, 0)
    dummy.scale.set(scale, scale, scale)
    dummy.updateMatrix()
    trunks.setMatrixAt(i, dummy.matrix)

    dummy.position.y = y + (isPine ? 2.2 : isDesert ? 1.6 : 2.7) * scale
    dummy.rotation.set(0, rng() * Math.PI * 2, 0)
    dummy.scale.set(scale, scale, scale)
    dummy.updateMatrix()
    foliage.setMatrixAt(i, dummy.matrix)
  }
  trunks.instanceMatrix.needsUpdate = true
  foliage.instanceMatrix.needsUpdate = true
  root.add(trunks, foliage)

  // rocas
  const rockCount = low ? 25 : 55
  const rockGeo = new THREE.IcosahedronGeometry(0.8, 0)
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8b8d88, roughness: 1, flatShading: true })
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount)
  for (let i = 0; i < rockCount; i++) {
    const s = rng() * length
    const side = rng() < 0.5 ? -1 : 1
    const off = side * (HALF_WIDTH + 7 + rng() * 22)
    const p = pointAt(s)
    const r = rightAt(s)
    const y = terrainY(p.y, Math.abs(off))
    const sc = 0.5 + rng() * 1.6
    dummy.position.set(p.x + r.x * off, y + sc * 0.35, p.z + r.z * off)
    dummy.rotation.set(rng() * 2, rng() * Math.PI * 2, rng() * 2)
    dummy.scale.set(sc, sc * 0.8, sc)
    dummy.updateMatrix()
    rocks.setMatrixAt(i, dummy.matrix)
  }
  rocks.instanceMatrix.needsUpdate = true
  rocks.castShadow = !low
  root.add(rocks)

  // ---- vallas publicitarias ----
  const billboardMat = new THREE.MeshBasicMaterial({
    map: makeBillboardTexture(0),
    side: THREE.DoubleSide,
    toneMapped: false,
  })
  const billboardCount = low ? 3 : 6
  for (let i = 0; i < billboardCount; i++) {
    const s = (i / billboardCount) * length + 40
    const side = i % 2 ? 1 : -1
    const p = pointAt(s)
    const r = rightAt(s)
    const pos = p.clone().addScaledVector(r, side * (HALF_WIDTH + 6.5))
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.5), billboardMat)
    plane.position.set(pos.x, p.y + 3.4, pos.z)
    plane.lookAt(p.x, p.y + 3.0, p.z)
    root.add(plane)
    const postGeo2 = new THREE.CylinderGeometry(0.1, 0.1, 3.2, 6)
    const postMat2 = new THREE.MeshStandardMaterial({ color: 0x3a4048, metalness: 0.6, roughness: 0.5 })
    for (const dx of [-1.4, 1.4]) {
      const post = new THREE.Mesh(postGeo2, postMat2)
      const offset = new THREE.Vector3(dx, 0, 0).applyQuaternion(plane.quaternion)
      post.position.set(plane.position.x + offset.x, p.y + 1.4, plane.position.z + offset.z)
      root.add(post)
    }
  }

  // ---- pórtico de salida (unos metros por delante de la línea) ----
  const startP = pointAt(0)
  const startT = tangentAt(0)
  const startYaw = Math.atan2(startT.x, startT.z)
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(HALF_WIDTH * 2, 2.2),
    new THREE.MeshStandardMaterial({ map: makeCheckerTexture(), roughness: 0.8, side: THREE.DoubleSide }),
  )
  line.rotation.order = 'YXZ'
  line.rotation.y = startYaw
  line.rotation.x = -Math.PI / 2
  line.position.set(startP.x, startP.y + 0.06, startP.z)
  root.add(line)

  const archS = 24
  const archP = pointAt(archS)
  const archT = tangentAt(archS)
  const archYaw = Math.atan2(archT.x, archT.z)
  const gantryMat = new THREE.MeshStandardMaterial({ color: 0x333a44, metalness: 0.7, roughness: 0.45 })
  const gantryGroup = new THREE.Group()
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 6, 8), gantryMat)
    const p = archP.clone().addScaledVector(rightAt(archS), side * (HALF_WIDTH + 0.8))
    post.position.set(p.x, p.y + 3, p.z)
    post.castShadow = true
    gantryGroup.add(post)
  }
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(HALF_WIDTH * 2 + 2, 1.5),
    new THREE.MeshBasicMaterial({ map: makeBannerTexture(), side: THREE.DoubleSide, toneMapped: false }),
  )
  banner.position.set(archP.x, archP.y + 5.3, archP.z)
  banner.rotation.y = archYaw + Math.PI
  gantryGroup.add(banner)
  root.add(gantryGroup)

  // ---- montañas ----
  const mountainMat1 = new THREE.MeshStandardMaterial({
    color: new THREE.Color(biome.mountain1).multiplyScalar(0.68),
    roughness: 1,
    flatShading: true,
    envMapIntensity: 0,
  })
  const mountainMat2 = new THREE.MeshStandardMaterial({
    color: new THREE.Color(biome.mountain2).multiplyScalar(0.68),
    roughness: 1,
    flatShading: true,
    envMapIntensity: 0,
  })
  const mountainGeo = new THREE.ConeGeometry(1, 1, 6)
  const mountainCount = 34
  for (let i = 0; i < mountainCount; i++) {
    const a = (i / mountainCount) * Math.PI * 2 + rng() * 0.08
    const dist = 900 + rng() * 650
    const height = 80 + rng() * 210
    const width = 70 + rng() * 160
    const m = new THREE.Mesh(mountainGeo, i % 2 ? mountainMat1 : mountainMat2)
    m.position.set(Math.cos(a) * dist, height / 2 - 1, Math.sin(a) * dist)
    m.scale.set(width, height, width)
    m.rotation.y = rng() * Math.PI
    root.add(m)
  }

  // ---- cielo ----
  const skyGeo = new THREE.SphereGeometry(4000, 32, 16)
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(biome.skyTop) },
      bottomColor: { value: new THREE.Color(biome.skyBottom) },
      sunColor: { value: new THREE.Color(biome.night ? '#cfe0ff' : biome.sun) },
      sunDir: { value: new THREE.Vector3(0.45, 0.55, -0.7).normalize() },
    },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vWorld = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform vec3 sunColor;
      uniform vec3 sunDir;
      varying vec3 vWorld;
      void main() {
        vec3 dir = normalize(vWorld);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(bottomColor, topColor, smoothstep(0.42, 0.92, h));
        float sun = pow(max(dot(dir, sunDir), 0.0), 420.0);
        float glow = pow(max(dot(dir, sunDir), 0.0), 9.0);
        col += sunColor * sun * 2.2;
        col += sunColor * glow * 0.22;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
  const sky = new THREE.Mesh(skyGeo, skyMat)
  root.add(sky)

  // estrellas de noche
  if (biome.night) {
    const starPos = []
    for (let i = 0; i < 900; i++) {
      const a = rng() * Math.PI * 2
      const y = 0.15 + rng() * 0.85
      const r = Math.sqrt(1 - y * y) * 3200
      starPos.push(Math.cos(a) * r, y * 3200, Math.sin(a) * r)
    }
    const starGeo = new THREE.BufferGeometry()
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3))
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
      color: 0xdfeaff,
      size: 2.2,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.9,
      fog: false,
    }))
    root.add(stars)
  } else {
    const cloudTex = makeCloudTexture()
    for (let i = 0; i < 8; i++) {
      const a = rng() * Math.PI * 2
      const dist = 700 + rng() * 900
      const cloud = new THREE.Sprite(new THREE.SpriteMaterial({
        map: cloudTex,
        transparent: true,
        opacity: 0.4 + rng() * 0.2,
        depthWrite: false,
        fog: false,
      }))
      cloud.position.set(Math.cos(a) * dist, 180 + rng() * 220, Math.sin(a) * dist)
      cloud.scale.set(320 + rng() * 240, 130 + rng() * 80, 1)
      root.add(cloud)
    }
  }

  // ---- entorno PBR ----
  const envTex = makeEnvTexture(biome)
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envMap = pmrem.fromEquirectangular(envTex).texture
  envTex.dispose()
  pmrem.dispose()
  scene.environment = envMap
  if ('environmentIntensity' in scene) scene.environmentIntensity = biome.night ? 0.35 : 0.65

  // ---- luces ----
  scene.fog = new THREE.Fog(new THREE.Color(biome.fog), biome.night ? 150 : 500, biome.night ? 1400 : 4500)
  const hemi = new THREE.HemisphereLight(
    new THREE.Color(biome.skyBottom),
    new THREE.Color(biome.grass1),
    biome.night ? 0.22 : 0.65,
  )
  root.add(hemi)

  const sunDir = new THREE.Vector3(0.45, 0.62, -0.65).normalize()
  const sun = new THREE.DirectionalLight(
    new THREE.Color(biome.night ? '#9fbcff' : biome.sun),
    biome.night ? 0.55 : 2.35,
  )
  sun.castShadow = true
  sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048)
  sun.shadow.camera.left = -60
  sun.shadow.camera.right = 60
  sun.shadow.camera.top = 60
  sun.shadow.camera.bottom = -60
  sun.shadow.camera.near = 1
  sun.shadow.camera.far = 400
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.03
  root.add(sun)
  root.add(sun.target)

  const updateSun = (pos) => {
    sun.target.position.copy(pos)
    sun.position.copy(pos).addScaledVector(sunDir, 120)
    sun.target.updateMatrixWorld()
  }
  updateSun(new THREE.Vector3(0, 6, 0))

  const dispose = () => {
    scene.environment = null
    envMap.dispose()
    root.removeFromParent()
  }

  return {
    root,
    curve,
    length,
    halfWidth: HALF_WIDTH,
    biome,
    pointAt,
    tangentAt,
    rightAt,
    curvatureAt,
    updateSun,
    dispose,
  }
}
