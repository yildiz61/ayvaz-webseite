import * as THREE from 'three'
import type { FrameContext, ViewHandle } from '../stage'
import { CAR_POINTS, createCar } from '../car'
import { createLift } from '../parts'
import { makeBeam, makeFloorDecal, makeGlow } from '../light'
import { brushedSteel } from '../materials'

export interface ScreenPoint {
  x: number
  y: number
  visible: boolean
}

export interface LiftScene extends ViewHandle {
  /** Scroll-Fortschritt 0–1, aktiver Prüfpunkt (-1 = keiner), bestanden */
  setState: (progress: number, active: number, passed: boolean) => void
  /** wird nach jedem Bild mit den Bildschirmpositionen der Prüfpunkte aufgerufen */
  onProject: (fn: (points: ScreenPoint[]) => void) => void
}

/** Reihenfolge wie in der Liste auf der Seite */
export const LIFT_CHECK_POINTS = [
  CAR_POINTS.headlightL,
  CAR_POINTS.wheelRear,
  CAR_POINTS.wheelFront,
  CAR_POINTS.steering,
  CAR_POINTS.underbody,
  CAR_POINTS.exhaust,
]

function hazardTexture() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 32
  const g = c.getContext('2d')!
  g.fillStyle = '#14151f'
  g.fillRect(0, 0, 256, 32)
  g.fillStyle = '#e9b53c'
  for (let x = -32; x < 256; x += 32) {
    g.beginPath()
    g.moveTo(x, 32)
    g.lineTo(x + 16, 32)
    g.lineTo(x + 32, 0)
    g.lineTo(x + 16, 0)
    g.fill()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  return tex
}

export async function createLiftScene(): Promise<LiftScene> {
  const scene = new THREE.Scene()
  scene.environmentIntensity = 0.5
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80)

  const lift = createLift({ length: 4.7, track: 1.96, railWidth: 0.5, armLength: 2.05, minHeight: 0.14, maxHeight: 1.62 })
  scene.add(lift.group)

  const car = await createCar()
  car.headlights.emissiveIntensity = 1.4
  scene.add(car.root)

  // Grube mit Warnmarkierung
  const pitEdge = new THREE.Group()
  const stripe = new THREE.MeshBasicMaterial({ map: hazardTexture(), toneMapped: false })
  const pitW = 3.4
  const pitL = 5.4
  for (const [w, x, z, rot] of [
    [pitL, pitW / 2, 0, Math.PI / 2],
    [pitL, -pitW / 2, 0, Math.PI / 2],
    [pitW, 0, pitL / 2, 0],
    [pitW, 0, -pitL / 2, 0],
  ] as const) {
    const tex = (stripe.map as THREE.Texture).clone()
    tex.repeat.set(w / 1.2, 1)
    tex.needsUpdate = true
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.09), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
    m.rotation.set(-Math.PI / 2, 0, rot)
    m.position.set(x, 0.002, z)
    pitEdge.add(m)
  }
  scene.add(pitEdge)
  const shadow = makeFloorDecal('shadow', 4.4, 6.6)
  scene.add(shadow)

  const key = new THREE.SpotLight('#fff1dc', 130, 0, 0.6, 0.85, 2)
  key.position.set(4, 7, 5)
  const rim = new THREE.DirectionalLight('#7f9bff', 2.4)
  rim.position.set(-5, 4, -6)
  const under = new THREE.PointLight('#ffffff', 0, 0, 2)
  under.position.set(0, 0.6, 0)
  scene.add(key, rim, under)

  // Handlampe des Prüfers
  const lamp = new THREE.Group()
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 20), brushedSteel())
  body.rotation.x = Math.PI / 2
  const tip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.05, 20),
    new THREE.MeshStandardMaterial({ color: '#2f5bff', emissive: '#2f5bff', emissiveIntensity: 0.4 }),
  )
  tip.rotation.x = Math.PI / 2
  tip.position.z = 0.2
  const lampLight = new THREE.PointLight('#fff0d0', 0, 0, 2)
  lampLight.position.z = 0.3
  const lampGlow = makeGlow('#fff2d6', 0.5, 0.9)
  lampGlow.position.z = 0.24
  const beam = makeBeam(1, 0.32, '#ffe7b8')
  beam.position.z = 0.22
  lamp.add(body, tip, lampLight, lampGlow, beam)
  scene.add(lamp)

  // Markierungen der Prüfpunkte als kleine Lichtringe
  const spots = LIFT_CHECK_POINTS.map(() => {
    const s = makeGlow('#ffd27a', 0.22, 0)
    scene.add(s)
    return s
  })

  // Kamerafahrt über den Scroll-Fortschritt
  const camPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(10.5, 4.6, 8.6),
    new THREE.Vector3(9.4, 3.2, 8.2),
    new THREE.Vector3(7.8, 1.5, 7.6),
    new THREE.Vector3(6.6, 0.9, 6.4),
    new THREE.Vector3(10.2, 3.6, 9.8),
  ])
  const lookPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.8, 0),
    new THREE.Vector3(0, 1.5, 0.1),
    new THREE.Vector3(0, 1.95, 0.2),
    new THREE.Vector3(0, 2.05, 0),
    new THREE.Vector3(0, 1.7, 0),
  ])

  let progress = 0
  let active = -1
  let passed = false
  const sm = { p: 0 }
  let width = 1
  let height = 1
  let projector: ((points: ScreenPoint[]) => void) | undefined
  const world = new THREE.Vector3()
  const lampTarget = new THREE.Vector3()
  const lampPos = new THREE.Vector3(2.2, 1.2, 2.5)
  const look = new THREE.Vector3()
  const projected: ScreenPoint[] = LIFT_CHECK_POINTS.map(() => ({ x: 0, y: 0, visible: false }))

  function update(ctx: FrameContext) {
    sm.p += (progress - sm.p) * 0.1
    const p = sm.p
    const liftT = THREE.MathUtils.smoothstep(p, 0.04, 0.4)
    const railTop = lift.setLift(liftT)
    car.root.position.y = railTop

    // Kamera
    const narrow = width / height < 0.9
    camPath.getPoint(p, camera.position)
    lookPath.getPoint(p, look)
    if (narrow) camera.position.multiplyScalar(0.98)
    camera.position.x += ctx.pointer.x * 0.25
    camera.lookAt(look)

    // Licht unter dem Auto, sobald es oben ist
    under.intensity = liftT * 5

    // Prüflampe fährt zum aktiven Punkt
    const target = active >= 0 && !passed ? LIFT_CHECK_POINTS[active] : undefined
    if (target) {
      car.root.localToWorld(world.copy(target))
      lampTarget.copy(world)
      // Lampe etwas vor dem Punkt Richtung Kamera
      const desired = world.clone().add(new THREE.Vector3(0.9, -0.25, 0.9).multiplyScalar(world.y > 1.2 ? 1 : 0.8))
      desired.y = Math.max(0.5, desired.y)
      lampPos.lerp(desired, 0.06)
    }
    lamp.position.copy(lampPos)
    lamp.lookAt(lampTarget)
    const on = target ? 1 : 0
    lampLight.intensity += (on * 4 - lampLight.intensity) * 0.1
    lampGlow.material.opacity = 0.2 + lampLight.intensity * 0.18
    const dist = lampPos.distanceTo(lampTarget)
    beam.scale.set(1, 1, Math.max(0.2, dist - 0.2))
    beam.material.uniforms.uIntensity.value = (lampLight.intensity / 4) * 0.5
    lamp.visible = liftT > 0.5

    // Prüfpunkte projizieren
    const halfW = ctx.rect.width / 2
    const halfH = ctx.rect.height / 2
    LIFT_CHECK_POINTS.forEach((pt, i) => {
      car.root.localToWorld(world.copy(pt))
      const s = spots[i]!
      s.position.copy(world)
      const state = passed || i < active ? 'done' : i === active ? 'active' : 'todo'
      const pulse = state === 'active' ? 0.5 + Math.sin(ctx.time * 5) * 0.2 : state === 'done' ? 0.35 : 0.12
      s.material.opacity = liftT > 0.6 ? pulse : 0
      s.material.color.set(state === 'done' ? '#7ee0a8' : '#ffd27a')
      world.project(camera)
      const out = projected[i]!
      out.x = (world.x * 0.5 + 0.5) * ctx.rect.width
      out.y = (-world.y * 0.5 + 0.5) * ctx.rect.height
      out.visible = liftT > 0.6 && world.z < 1 && Math.abs(out.x - halfW) < halfW && Math.abs(out.y - halfH) < halfH
    })
    projector?.(projected)
  }

  return {
    scene,
    camera,
    update,
    setState(p, a, done) {
      progress = p
      active = a
      passed = done
    },
    onProject(fn) {
      projector = fn
    },
    resize(w, h) {
      width = w
      height = h
      camera.aspect = w / h
      camera.fov = w / h < 0.9 ? 40 : 32
      camera.updateProjectionMatrix()
    },
  }
}
