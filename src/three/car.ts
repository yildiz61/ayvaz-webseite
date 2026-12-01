import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { anthracitePaint, brushedSteel, darkSteel, lamp, pianoBlack, tintedGlass } from './materials'

/**
 * 3D-Modell: „Car Concept“ (Khronos glTF Sample Assets) von Eric Chadwick / Darmstadt Graphics Group,
 * CC BY 4.0, basierend auf „Free Concept Car 004“ von Unity Fan (CC0). Für die Seite auf die
 * Karosserie reduziert, ohne Texturen und Logos, Materialien hier neu vergeben.
 */

const MODEL_URL = `${import.meta.env.BASE_URL}models/car.glb`

/** Markante Punkte am Fahrzeug (Modellkoordinaten, Front zeigt nach +Z, Boden y = 0) */
export const CAR_POINTS = {
  headlightL: new THREE.Vector3(0.64, 0.655, 2.21),
  headlightR: new THREE.Vector3(-0.64, 0.655, 2.21),
  wheelFront: new THREE.Vector3(1.0, 0.38, 1.46),
  wheelRear: new THREE.Vector3(1.0, 0.38, -1.31),
  steering: new THREE.Vector3(0.45, 0.2, 1.45),
  underbody: new THREE.Vector3(0, 0.1, 0.05),
  exhaust: new THREE.Vector3(0, 0.18, -1.82),
}

let template: Promise<THREE.Group> | undefined

function styleMaterials(root: THREE.Object3D) {
  const shared = {
    paintMain: anthracitePaint(),
    paintAccent: pianoBlack(),
    glass: tintedGlass(),
    trim: darkSteel(),
    tire: new THREE.MeshStandardMaterial({ color: '#0e0f17', roughness: 0.88, metalness: 0 }),
    rim: brushedSteel({ color: '#a9aeb8', roughness: 0.24 }),
    disc: darkSteel({ color: '#5b5f6e', roughness: 0.32 }),
    caliper: new THREE.MeshPhysicalMaterial({ color: '#2f5bff', roughness: 0.3, clearcoat: 1 }),
    mirror: darkSteel({ color: '#7d8194', roughness: 0.05, metalness: 1 }),
    brake: lamp('#ff2a3d', 0.6),
    signal: lamp('#ffae42', 0.3),
  }
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    const name = (mesh.material as THREE.Material).name ?? ''
    let mat: THREE.Material = shared.trim
    if (/^Paint 1/.test(name)) mat = shared.paintMain
    else if (/^Paint 2/.test(name)) mat = shared.paintAccent
    else if (name === 'Glass') mat = shared.glass
    else if (/^Tire/.test(name)) mat = shared.tire
    else if (/^Rim/.test(name)) mat = shared.rim
    else if (name === 'Disc') mat = shared.disc
    else if (name === 'Brake') mat = shared.caliper
    else if (name === 'Mirror') mat = shared.mirror
    else if (name === 'Brakelight') mat = shared.brake
    else if (name === 'Signallight') mat = shared.signal
    else if (name === 'Headlight') mat = lamp('#fff3dc', 0)
    mat.name = name
    mesh.material = mat
    mesh.userData.role = name
  })
}

function loadTemplate() {
  template ??= new Promise<THREE.Group>((resolve, reject) => {
    const loader = new GLTFLoader()
    loader.setMeshoptDecoder(MeshoptDecoder)
    loader.load(
      MODEL_URL,
      (gltf) => {
        const root = gltf.scene
        styleMaterials(root)
        resolve(root)
      },
      undefined,
      reject,
    )
  })
  return template
}

export interface CarInstance {
  root: THREE.Group
  /** Scheinwerfer-Material dieser Instanz – Helligkeit über emissiveIntensity */
  headlights: THREE.MeshStandardMaterial
}

/** Eine eigenständige Kopie des Autos (Geometrie geteilt, Scheinwerfer je Instanz) */
export async function createCar(): Promise<CarInstance> {
  const base = await loadTemplate()
  const root = base.clone(true)
  const headlights = lamp('#fff3dc', 0)
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (mesh.isMesh && mesh.userData.role === 'Headlight') mesh.material = headlights
  })
  return { root, headlights }
}

export function preloadCar() {
  return loadTemplate()
}

/**
 * Gespiegelte, nach unten ausblendende Kopie als Bodenreflexion.
 * Funktioniert ohne echten Boden, also auch über dem transparenten Seitenhintergrund.
 */
export function createReflection(source: THREE.Object3D, strength = 0.22) {
  const mirror = source.clone(true)
  mirror.scale.y = -1
  const cache = new Map<THREE.Material, THREE.Material>()
  mirror.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    const original = mesh.material as THREE.Material
    let mat = cache.get(original)
    if (!mat) {
      mat = original.clone()
      mat.transparent = true
      mat.depthWrite = false
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uStrength = { value: strength }
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying float vReflY;')
          .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvReflY = (modelMatrix * vec4(transformed, 1.0)).y;')
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float vReflY;\nuniform float uStrength;')
          .replace(
            '#include <dithering_fragment>',
            '#include <dithering_fragment>\ngl_FragColor.a *= uStrength * smoothstep(-0.85, 0.0, vReflY);',
          )
      }
      mat.customProgramCacheKey = () => `refl-${original.uuid}`
      cache.set(original, mat)
    }
    mesh.material = mat
    mesh.renderOrder = -2
  })
  return mirror
}
