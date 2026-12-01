import * as THREE from 'three'
import type { FrameContext, ViewHandle } from '../stage'
import { createPlakette } from '../parts'
import { makeGlow } from '../light'

/**
 * Die HU-Plakette als schwebende Medaille. Beim Scrollen dreht sie sich zur Kamera,
 * und der Monatsring dreht sich so, dass der Monat der nächsten HU oben steht.
 */
export interface PlaketteScene extends ViewHandle {
  setProgress: (p: number) => void
}

export async function createPlaketteScene(year: number, month: number): Promise<PlaketteScene> {
  await document.fonts?.ready
  const scene = new THREE.Scene()
  scene.environmentIntensity = 0.55
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
  camera.position.set(0, 0, 4.6)

  const medal = createPlakette(year, 1)
  const holder = new THREE.Group()
  holder.add(medal.group)
  scene.add(holder)

  const key = new THREE.SpotLight('#fff1dc', 70, 0, 0.6, 0.9, 2)
  key.position.set(2.5, 3.5, 4)
  const rim = new THREE.DirectionalLight('#7f9bff', 2.2)
  rim.position.set(-3, 2, -3)
  scene.add(key, rim)

  // Lichtpunkt, der als Glanz über die Medaille wandert
  const glint = new THREE.Group()
  const glintLight = new THREE.PointLight('#ffd9a0', 6, 0, 2)
  glint.add(glintLight, makeGlow('#fff4dc', 0.12), makeGlow('#ffcf8a', 0.8, 0.5))
  scene.add(glint)

  const target = (month / 12) * Math.PI * 2
  let progress = 0
  const smooth = { p: 0 }
  const pointer = new THREE.Vector2()

  function update(ctx: FrameContext) {
    smooth.p += (progress - smooth.p) * 0.08
    pointer.lerp(ctx.pointer, 0.05)
    const p = smooth.p
    const turn = THREE.MathUtils.smoothstep(p, 0, 0.62)

    holder.rotation.y = (1 - turn) * -1.35 + pointer.x * 0.18
    holder.rotation.x = (1 - turn) * 0.45 - pointer.y * 0.12
    holder.position.y = Math.sin(ctx.time * 0.9) * 0.04
    // Monatsring „wählt“ den Fälligkeitsmonat
    medal.face.rotation.z = target + (1 - turn) * Math.PI * 1.5

    const sweep = THREE.MathUtils.lerp(-2.4, 2.4, THREE.MathUtils.smoothstep(p, 0.25, 0.95))
    glint.position.set(sweep, 0.9 + Math.sin(ctx.time * 0.8) * 0.1, 1.6)
  }

  return {
    scene,
    camera,
    update,
    setProgress: (p) => (progress = p),
    resize(w, h) {
      camera.aspect = w / h
      camera.position.z = w / h < 0.9 ? 5.6 : 4.6
      camera.updateProjectionMatrix()
    },
  }
}
