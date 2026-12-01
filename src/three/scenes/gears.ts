import * as THREE from 'three'
import type { FrameContext, ViewHandle } from '../stage'
import { createGearTrain } from '../parts'
import { makeGlow } from '../light'
import type { GearSpec } from '@/utils/gear'

/** Ineinandergreifende Zahnräder aus Porzellan und Champagner-Metall, angetrieben vom Scrollen */
export async function createGearScene(specs: GearSpec[], tilt = { x: -0.55, y: 0.5 }): Promise<ViewHandle> {
  const scene = new THREE.Scene()
  scene.environmentIntensity = 0.7
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50)

  const train = createGearTrain(specs, 0.12, 0.18)
  const holder = new THREE.Group()
  holder.rotation.set(tilt.x, tilt.y, 0)
  holder.add(train.group)
  scene.add(holder)

  const sphere = new THREE.Box3().setFromObject(train.group).getBoundingSphere(new THREE.Sphere())

  const key = new THREE.SpotLight('#fff1dc', 60, 0, 0.7, 0.9, 2)
  key.position.set(2, 3, 4)
  const rim = new THREE.DirectionalLight('#7f9bff', 2)
  rim.position.set(-3, 1, -2)
  scene.add(key, rim)

  const orb = new THREE.Group()
  orb.add(new THREE.PointLight('#ffd9a0', 5, 0, 2), makeGlow('#fff4dc', 0.1), makeGlow('#ffcf8a', 0.7, 0.45))
  scene.add(orb)

  let smoothScroll = window.scrollY

  function update(ctx: FrameContext) {
    smoothScroll += (window.scrollY - smoothScroll) * 0.12
    train.turn(smoothScroll * 0.35 + ctx.time * 4)
    holder.rotation.y = tilt.y + ctx.pointer.x * 0.08
    const a = ctx.time * 0.45
    orb.position.set(Math.cos(a) * sphere.radius * 1.1, Math.sin(a * 1.3) * 0.4, 0.9 + Math.sin(a) * 0.4)
  }

  return {
    scene,
    camera,
    update,
    resize(w, h) {
      camera.aspect = w / h
      const fit = sphere.radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))
      camera.position.set(0, 0, (w / h < 1 ? fit / (w / h) : fit) * 0.82)
      camera.lookAt(0, 0, 0)
      camera.updateProjectionMatrix()
    },
  }
}
