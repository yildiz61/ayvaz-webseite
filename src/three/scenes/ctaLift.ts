import * as THREE from 'three'
import { gsap } from 'gsap'
import type { FrameContext, ViewHandle } from '../stage'
import { createLift } from '../parts'
import { makeBeam, makeFloorDecal, makeGlow } from '../light'

/** Kleine Hebebühne, die den HTML-Button „Termin vereinbaren“ ins Licht hebt */
export interface CtaLiftScene extends ViewHandle {
  raise: () => void
  /** Bildschirmposition (px, relativ zur View) der Plattform-Mitte */
  onProject: (fn: (x: number, y: number, top: boolean) => void) => void
}

export async function createCtaLift(): Promise<CtaLiftScene> {
  const scene = new THREE.Scene()
  scene.environmentIntensity = 0.45
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40)
  camera.position.set(4.6, 1.6, 2.4)

  const lift = createLift({ length: 1.9, track: 0, railWidth: 0.95, armLength: 1.05, minHeight: 0.1, maxHeight: 1.02 })
  scene.add(lift.group)
  scene.add(makeFloorDecal('shadow', 2.2, 2.8))

  const key = new THREE.SpotLight('#fff1dc', 40, 0, 0.6, 0.9, 2)
  key.position.set(3, 4, 3)
  const rim = new THREE.DirectionalLight('#7f9bff', 2)
  rim.position.set(-3, 2, -3)
  scene.add(key, rim)

  // Spot von oben, sobald die Bühne oben ist
  const spot = makeBeam(2.6, 0.95, '#ffe9c4')
  spot.rotation.x = Math.PI / 2
  spot.position.set(0, 3.6, 0)
  const spotGlow = makeGlow('#fff2d6', 0.6, 0)
  spotGlow.position.set(0, 3.6, 0)
  scene.add(spot, spotGlow)

  const st = { lift: 0, light: 0 }
  const base = new THREE.Vector3(4.6, 1.6, 2.4)
  let projector: ((x: number, y: number, top: boolean) => void) | undefined
  const top = new THREE.Vector3()
  const look = new THREE.Vector3(0, 0.7, 0)

  function update(ctx: FrameContext) {
    const railTop = lift.setLift(st.lift)
    camera.position.set(base.x + ctx.pointer.x * 0.3, base.y + ctx.pointer.y * 0.15, base.z)
    camera.lookAt(look)
    spot.material.uniforms.uIntensity.value = 0.42 * st.light
    spotGlow.material.opacity = st.light
    top.set(0, railTop, 0).project(camera)
    projector?.((top.x * 0.5 + 0.5) * ctx.rect.width, (-top.y * 0.5 + 0.5) * ctx.rect.height, st.lift > 0.98)
  }

  return {
    scene,
    camera,
    update,
    raise() {
      gsap
        .timeline()
        .to(st, { lift: 1, duration: 2.4, ease: 'power2.inOut' })
        .to(st, { light: 1, duration: 0.8, ease: 'power2.out' }, '-=0.3')
    },
    onProject(fn) {
      projector = fn
    },
    resize(w, h) {
      camera.aspect = w / h
      if (w / h < 0.9) base.set(6.2, 1.7, 3.2)
      else base.set(4.6, 1.6, 2.4)
      camera.updateProjectionMatrix()
    },
  }
}
