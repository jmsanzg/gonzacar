// Carga y clona los coches GLTF generados en Blender, aplicando pintura y
// materiales PBR por coche.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const base = import.meta.env.BASE_URL
const MODELS = {
  hatch: `${base}models/hatch.glb`,
  sedan: `${base}models/sedan.glb`,
  sports: `${base}models/sports.glb`,
  hyper: `${base}models/hyper.glb`,
  golf: `${base}models/golf.glb`,
}

let templates = null
let loading = null

export function loadCarModels() {
  if (templates) return Promise.resolve(templates)
  if (loading) return loading
  const loader = new GLTFLoader()
  loading = Promise.all(
    Object.entries(MODELS).map(([style, url]) =>
      loader.loadAsync(url).then((gltf) => [style, gltf.scene]),
    ),
  )
    .then((entries) => {
      templates = new Map(entries)
      return templates
    })
    .catch((err) => {
      loading = null
      throw err
    })
  return loading
}

function findNode(model, style, base) {
  const prefix = `${base}_${style}`
  let found = null
  model.traverse((obj) => {
    if (found) return
    if (obj.name === prefix || obj.name.startsWith(`${prefix}.`)) found = obj
  })
  return found
}

export function createCarFromModel(car, opts = {}) {
  if (!templates) return null
  const style = car.model && templates.has(car.model)
    ? car.model
    : templates.has(car.style) ? car.style : 'sports'
  const template = templates.get(style)
  if (!template) return null

  const model = template.clone(true)
  const wrapper = new THREE.Group()

  // Blender exporta con el morro hacia -Z; el juego usa +Z.
  model.rotation.y = Math.PI
  wrapper.add(model)

  const night = !!opts.night
  const materialClones = new Map()
  let brakeMat = null
  let headMat = null

  const remap = (mat) => {
    if (!mat) return mat
    const name = mat.name || ''
    if (name.startsWith('Paint')) {
      if (!materialClones.has(mat)) {
        const clone = mat.clone()
        clone.color.set(car.color)
        clone.envMapIntensity = 1.15
        materialClones.set(mat, clone)
      }
      return materialClones.get(mat)
    }
    if (name.startsWith('Glass')) {
      mat.side = THREE.DoubleSide
      return mat
    }
    if (name.startsWith('BrakeLight')) {
      if (!materialClones.has(mat)) {
        const clone = mat.clone()
        clone.emissiveIntensity = night ? 2.4 : 0.85
        materialClones.set(mat, clone)
        brakeMat = clone
      }
      return materialClones.get(mat)
    }
    if (name.startsWith('Headlight')) {
      if (!materialClones.has(mat)) {
        const clone = mat.clone()
        clone.emissiveIntensity = night ? 3.2 : 0.8
        materialClones.set(mat, clone)
        headMat = clone
      }
      return materialClones.get(mat)
    }
    return mat
  }

  model.traverse((obj) => {
    if (!obj.isMesh) return
    obj.castShadow = true
    obj.receiveShadow = true
    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map(remap)
    } else {
      obj.material = remap(obj.material)
    }
  })

  const body = findNode(model, style, 'Body')
  const wheels = []
  for (const [corner, front] of [['FL', true], ['FR', true], ['RL', false], ['RR', false]]) {
    const spinGroup = findNode(model, style, `Wheel${corner}`)
    if (!spinGroup) continue
    const steerGroup = front ? findNode(model, style, `Steer${corner}`) : null
    wheels.push({ spinGroup, steerGroup, isFront: front, spin: 0 })
  }

  if (night && opts.player) {
    const target = new THREE.Object3D()
    target.position.set(0, 0.45, 26)
    wrapper.add(target)
    for (const side of [-1, 1]) {
      const spot = new THREE.SpotLight(0xfff1cf, 45, 55, 0.55, 0.55, 1.2)
      spot.position.set(side * 0.62, 0.8, 1.9)
      spot.target = target
      wrapper.add(spot)
    }
  }

  wrapper.userData = {
    body: body || new THREE.Group(),
    wheels,
    tailMat: brakeMat,
    brakeIntensity: night ? 2.4 : 0.85,
    headMat,
    modelRotated: true,
  }
  return wrapper
}
