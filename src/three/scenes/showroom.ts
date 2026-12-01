import * as THREE from 'three'
import { gsap } from 'gsap'
import type { FrameContext, ViewHandle } from '../stage'
import { CAR_POINTS, createCar, createReflection } from '../car'
import { makeBeam, makeFloorDecal, makeGlow } from '../light'

/**
 * Intro + Hero in einer Einstellung:
 * Dunkelheit → ein Lichtpunkt zündet die Scheinwerfer → Tagfahrlicht → Fernlicht → Studiolicht → Kamerafahrt.
 */

export interface Showroom extends ViewHandle {
  intro: (hooks: { onLightsOn: () => void; onReveal: () => void }) => gsap.core.Timeline
  /** sofort in den Endzustand (Überspringen, reduzierte Bewegung) */
  settle: () => void
}

interface Pose {
  pos: THREE.Vector3
  target: THREE.Vector3
}

export async function createShowroom(): Promise<Showroom> {
  const scene = new THREE.Scene()
  scene.environmentIntensity = 0
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80)

  const car = await createCar()
  const turntable = new THREE.Group()
  turntable.add(car.root)
  scene.add(turntable)

  const reflection = createReflection(car.root, 0.2)
  turntable.add(reflection)
  const reflectionLamps: THREE.MeshStandardMaterial[] = []
  reflection.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.isMesh && m.userData.role === 'Headlight') reflectionLamps.push(m.material as THREE.MeshStandardMaterial)
  })

  const shadow = makeFloorDecal('shadow', 3.4, 6.2)
  shadow.position.y = 0.002
  turntable.add(shadow)

  const pool = makeFloorDecal('light', 4.2, 7, '#ffe7b8')
  pool.position.set(0, 0.004, 5.1)
  turntable.add(pool)

  // Scheinwerfer: Kern, Lichthof, anamorpher Streifen, Lichtkegel
  const lamps = [CAR_POINTS.headlightL, CAR_POINTS.headlightR].map((p) => {
    const g = new THREE.Group()
    g.position.copy(p)
    const core = makeGlow('#fff6e6', 0.22)
    const halo = makeGlow('#ffe2a8', 1.6, 0.55)
    const streak = makeGlow('#bcd2ff', 1, 0.5)
    streak.scale.set(3.6, 0.07, 1)
    const beam = makeBeam(7.5, 1.6, '#ffe9c4')
    beam.rotation.x = 0.07
    g.add(core, halo, streak, beam)
    turntable.add(g)
    return { core, halo, streak, beam }
  })

  // Licht
  const key = new THREE.SpotLight('#fff1dc', 0, 0, 0.55, 0.85, 2)
  key.position.set(3.5, 6.5, 5)
  key.target.position.set(0, 0.4, 0)
  const rim = new THREE.DirectionalLight('#7f9bff', 0)
  rim.position.set(-5, 3.5, -6)
  // zweites Kantenlicht von hinten rechts, damit der dunkle Lack Kontur bekommt
  const rim2 = new THREE.DirectionalLight('#e8eeff', 0)
  rim2.position.set(6, 2.5, -4)
  // breites, weiches Licht von oben wie eine Softbox – zeichnet die Dachlinie
  const top = new THREE.SpotLight('#ffffff', 0, 0, 0.9, 1, 2)
  top.position.set(0, 5.2, 0.6)
  top.target.position.set(0, 0, 0.4)
  const fill = new THREE.HemisphereLight('#c9d4ff', '#0b0c1a', 0)
  scene.add(key, key.target, rim, rim2, top, top.target, fill)

  // Der Lichtpunkt – nur im Intro: Funke, der die Scheinwerfer zündet
  const orb = new THREE.Group()
  const orbLight = new THREE.PointLight('#ffd9a0', 0, 0, 2)
  const orbCore = makeGlow('#fff4dc', 0.16)
  const orbHalo = makeGlow('#ffcf8a', 1.1, 0.6)
  orb.add(orbLight, orbCore, orbHalo)
  scene.add(orb)

  const introPath = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0.95, 6.2),
    new THREE.Vector3(1.6, 1.5, 4.4),
    CAR_POINTS.headlightL.clone(),
  )

  // Animierter Zustand
  const st = { orb: 0, path: 0, drl: 0, beam: 0, env: 0, key: 0, rim: 0, pose: 0, idle: 0 }

  let width = 1
  let height = 1
  const tmpPos = new THREE.Vector3()
  const tmpTarget = new THREE.Vector3()
  const smoothPointer = new THREE.Vector2()

  /** Handy & schmale Fenster: Auto mittig unter dem Text statt rechts daneben */
  const isCompact = () => window.innerWidth < 900

  function poses(): { intro: Pose; hero: Pose } {
    if (isCompact()) {
      // Abstand so wählen, dass das Auto in der Breite sicher ins Bild passt
      const fit = THREE.MathUtils.clamp(1 / (width / height), 1, 2.6)
      return {
        intro: { pos: new THREE.Vector3(0, 0.8, 5.2 + 3.6 * fit), target: new THREE.Vector3(0, 0.62, 2.2) },
        hero: { pos: new THREE.Vector3(6.2, 2.2, 7.8).multiplyScalar(0.62 + 0.4 * fit), target: new THREE.Vector3(0, 0.45, 0.1) },
      }
    }
    return width / height < 0.9
      ? {
          intro: { pos: new THREE.Vector3(0, 0.8, 12.5), target: new THREE.Vector3(0, 0.62, 2.2) },
          hero: { pos: new THREE.Vector3(6.4, 2.6, 9.6), target: new THREE.Vector3(0, 0.35, 0.2) },
        }
      : {
          intro: { pos: new THREE.Vector3(0, 0.78, 8.6), target: new THREE.Vector3(0, 0.62, 2.2) },
          hero: { pos: new THREE.Vector3(6.5, 1.95, 8.0), target: new THREE.Vector3(0, 0.5, 0.15) },
        }
  }

  function update(ctx: FrameContext) {
    const { time, rect } = ctx
    const compact = isCompact()

    // Kamera: Intro-Pose → Hero-Pose, danach Maus-Parallaxe und Scroll-Abschied
    const p = poses()
    const t = st.pose
    tmpPos.lerpVectors(p.intro.pos, p.hero.pos, t)
    tmpTarget.lerpVectors(p.intro.target, p.hero.target, t)
    smoothPointer.lerp(ctx.pointer, 0.04)
    const scrollOut = THREE.MathUtils.clamp(-rect.top / Math.max(rect.height, 1), 0, 1)
    tmpPos.x += smoothPointer.x * 0.45 * t
    tmpPos.y += smoothPointer.y * 0.25 * t + scrollOut * 1.6
    tmpPos.z -= scrollOut * 1.2
    camera.position.copy(tmpPos)
    camera.lookAt(tmpTarget)

    // Bildausschnitt: auf breiten Schirmen rechts neben dem Text, mobil sitzt die Bühne selbst unter dem Text
    const shiftX = compact ? 0 : -width * 0.23 * t
    camera.setViewOffset(width, height, shiftX, 0, width, height)

    turntable.rotation.y = Math.sin(time * 0.12) * 0.06 * st.idle - scrollOut * 0.5

    // Scheinwerfer
    const lampPower = st.drl * 1.6 + st.beam * 5
    car.headlights.emissiveIntensity = lampPower
    reflectionLamps.forEach((m) => (m.emissiveIntensity = lampPower))
    for (const l of lamps) {
      l.core.material.opacity = Math.min(1, st.drl + st.beam)
      l.halo.material.opacity = 0.18 * st.drl + 0.5 * st.beam
      l.halo.scale.setScalar(0.9 + st.beam * 1.1)
      // der anamorphe Streifen gehört zum Intro und klingt danach ab
      l.streak.material.opacity = 0.55 * st.beam * (1 - 0.8 * st.idle)
      l.beam.material.uniforms.uIntensity.value = 0.38 * st.beam
    }
    ;(pool.material as THREE.MeshBasicMaterial).opacity = 0.42 * st.beam

    // Studiolicht
    scene.environmentIntensity = 0.8 * st.env
    key.intensity = 170 * st.key
    rim.intensity = 3 * st.rim
    rim2.intensity = 2.2 * st.rim
    top.intensity = 60 * st.key
    fill.intensity = 0.45 * st.env

    // Lichtpunkt: gleitet im Intro in den Scheinwerfer und verschwindet dort
    introPath.getPoint(st.path, orb.position)
    orb.visible = st.orb > 0.001
    orbLight.intensity = 1.6 * st.orb
    orbCore.material.opacity = st.orb
    orbHalo.material.opacity = 0.6 * st.orb
    orbHalo.scale.setScalar(1.1 + Math.sin(time * 2.1) * 0.08)
  }

  function intro(hooks: { onLightsOn: () => void; onReveal: () => void }) {
    const tl = gsap.timeline()
    tl.to(st, { orb: 1, duration: 0.9, ease: 'sine.out' })
      .to(st, { path: 1, duration: 1.35, ease: 'power2.inOut' }, '+=0.05')
      .to(st, { orb: 0, duration: 0.22, ease: 'power2.in' }, '-=0.18')
      .to(st, { keyframes: { drl: [0, 1, 0.08, 1, 0.3, 1] }, duration: 0.55, ease: 'none' }, '-=0.05')
      .to(st, { beam: 1, duration: 0.45, ease: 'power3.out' }, '+=0.2')
      .addLabel('lightsOn', '+=0.3')
      .call(hooks.onLightsOn, [], 'lightsOn')
      .to(st, { env: 1, key: 1, rim: 1, duration: 1.8, ease: 'power2.inOut' }, 'lightsOn')
      .to(st, { pose: 1, duration: 2.4, ease: 'power3.inOut' }, 'lightsOn')
      .to(st, { beam: 0.5, drl: 1, duration: 1.6, ease: 'sine.inOut' }, 'lightsOn+=0.5')
      .to(st, { idle: 1, duration: 1.6, ease: 'sine.inOut' }, 'lightsOn+=0.9')
      .call(hooks.onReveal, [], 'lightsOn+=1.35')
    return tl
  }

  function settle() {
    Object.assign(st, { orb: 0, path: 1, drl: 1, beam: 0.5, env: 1, key: 1, rim: 1, pose: 1, idle: 1 })
  }

  return {
    scene,
    camera,
    update,
    intro,
    settle,
    resize(w, h) {
      width = w
      height = h
      camera.aspect = w / h
      camera.fov = isCompact() ? 32 : 28
      camera.updateProjectionMatrix()
    },
  }
}
