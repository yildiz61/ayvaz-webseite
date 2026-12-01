import * as THREE from 'three'
import { gearProfile, placeGearTrain, type GearSpec } from '@/utils/gear'
import { scissorGeometry, type ScissorOptions } from '@/utils/scissor'
import { plaketteFor } from '@/utils/hu'
import { anthracitePaint, brushedSteel, darkSteel, satinGraphite, signalYellow } from './materials'

/* ------------------------------------------------------------------ */
/* Zahnräder                                                           */
/* ------------------------------------------------------------------ */

const gearGeoCache = new Map<string, THREE.ExtrudeGeometry>()

export function gearGeometry(teeth: number, module: number, depth: number) {
  const key = `${teeth}-${module}-${depth}`
  const cached = gearGeoCache.get(key)
  if (cached) return cached
  const p = gearProfile(teeth, module)
  const shape = new THREE.Shape(p.outline.map(([x, y]) => new THREE.Vector2(x, y)))
  const hub = new THREE.Path()
  hub.absarc(0, 0, p.hubRadius, 0, Math.PI * 2, true)
  shape.holes.push(hub)
  for (const h of p.holes) {
    const hole = new THREE.Path()
    hole.absarc(h.x, h.y, h.r, 0, Math.PI * 2, true)
    shape.holes.push(hole)
  }
  const bevel = module * 0.16
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 24,
  })
  geo.translate(0, 0, -depth / 2)
  gearGeoCache.set(key, geo)
  return geo
}

export interface GearTrain3D {
  group: THREE.Group
  /** Drehung aus einem fortlaufenden Wert (z. B. Scrollposition in px) */
  turn: (value: number) => void
}

export function createGearTrain(specs: GearSpec[], module = 0.12, depth = 0.16): GearTrain3D {
  const group = new THREE.Group()
  const placed = placeGearTrain(specs, module)
  const mats = [brushedSteel(), anthracitePaint(), signalYellow()]
  const spinners = placed.map((g, i) => {
    // genau ein gelbes Rad pro Getriebe als Akzent
    const mat = i === 1 ? mats[2]! : i % 2 === 0 ? mats[0]! : mats[1]!
    const mesh = new THREE.Mesh(gearGeometry(g.teeth, module, depth), mat)
    mesh.position.set(g.x, g.y, (i % 2) * 0.004)
    group.add(mesh)
    return { mesh, g }
  })
  // um den Schwerpunkt zentrieren
  const box = new THREE.Box3().setFromObject(group)
  const center = box.getCenter(new THREE.Vector3())
  group.children.forEach((c) => c.position.sub(center))

  return {
    group,
    turn(value: number) {
      for (const { mesh, g } of spinners) {
        mesh.rotation.z = THREE.MathUtils.degToRad(g.phase + (g.dir * 6 * value) / g.teeth)
      }
    },
  }
}

/* ------------------------------------------------------------------ */
/* Scherenhebebühne                                                    */
/* ------------------------------------------------------------------ */

export interface Lift3D {
  group: THREE.Group
  /** Hub 0–1 setzen; liefert die Oberkante der Fahrschienen (y) */
  setLift: (t: number) => number
}

interface LiftOptions {
  /** Länge der Fahrschienen (entlang z) */
  length: number
  /** Abstand der beiden Schienen (Mitte zu Mitte, entlang x); 0 = eine Schiene */
  track: number
  railWidth: number
  armLength: number
  minHeight: number
  maxHeight: number
}

export function createLift(o: LiftOptions): Lift3D {
  const group = new THREE.Group()
  const steel = darkSteel({ color: '#30334a' })
  const armMat = satinGraphite({ color: '#2b2e45' })
  const pinMat = brushedSteel()
  const railMat = satinGraphite({ color: '#24273c' })
  const red = new THREE.MeshPhysicalMaterial({ color: '#c8323a', roughness: 0.35, clearcoat: 1 })
  const blue = new THREE.MeshPhysicalMaterial({ color: '#2f5bff', roughness: 0.3, clearcoat: 1 })

  const baseH = 0.08
  const railH = 0.11
  const sides = o.track > 0 ? [-o.track / 2, o.track / 2] : [0]

  // Grundplatten
  for (const x of sides) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(o.railWidth * 1.1, baseH, o.length * 0.62), steel)
    base.position.set(x, baseH / 2, 0)
    group.add(base)
  }

  const armGeo = new THREE.BoxGeometry(0.07, 0.11, 1)
  const pinGeo = new THREE.CylinderGeometry(0.045, 0.045, o.railWidth * 0.9, 20).rotateZ(Math.PI / 2)
  const armSets = sides.map((x) => {
    const arms = Array.from({ length: 4 }, (_, i) => {
      const m = new THREE.Mesh(armGeo, armMat)
      m.position.x = x + (i % 2 ? 0.09 : -0.09)
      group.add(m)
      return m
    })
    const pins = Array.from({ length: 2 }, () => {
      const p = new THREE.Mesh(pinGeo, pinMat)
      p.position.x = x
      group.add(p)
      return p
    })
    return { arms, pins }
  })

  // Hydraulikzylinder (nur optisch, an der ersten Seite)
  const cylBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1, 16), blue)
  const cylRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 12), pinMat)
  group.add(cylBody, cylRod)

  // Fahrschienen mit roten Auffahrrampen
  const rails = new THREE.Group()
  for (const x of sides) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(o.railWidth, railH, o.length), railMat)
    rail.position.set(x, -railH / 2, 0)
    const top = new THREE.Mesh(new THREE.BoxGeometry(o.railWidth * 0.96, 0.012, o.length * 0.98), steel)
    top.position.set(x, 0.002, 0)
    rails.add(rail, top)
    for (const dir of [-1, 1]) {
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(o.railWidth, 0.03, 0.34), red)
      ramp.position.set(x, -0.03, dir * (o.length / 2 + 0.15))
      ramp.rotation.x = dir * 0.28
      rails.add(ramp)
    }
  }
  group.add(rails)

  // Der Scheren-Helfer rechnet in SVG-Koordinaten (y nach unten, Boden bei 0) – hier umrechnen.
  const scissor: ScissorOptions = {
    cx: 0,
    baseY: 0,
    armLength: o.armLength,
    stages: 2,
    minHeight: o.minHeight,
    maxHeight: o.maxHeight,
  }
  const dir = new THREE.Vector3()
  const place = (mesh: THREE.Object3D, z1: number, y1: number, z2: number, y2: number) => {
    dir.set(0, y2 - y1, z2 - z1)
    const len = dir.length()
    mesh.position.y = (y1 + y2) / 2
    mesh.position.z = (z1 + z2) / 2
    mesh.scale.z = len
    mesh.rotation.x = -Math.atan2(y2 - y1, z2 - z1)
  }

  const up = (y: number) => baseH - y

  function setLift(t: number) {
    const geo = scissorGeometry(t, scissor)
    for (const { arms, pins } of armSets) {
      geo.arms.forEach((a, i) => {
        const arm = arms[i]
        if (arm) place(arm, a.x1, up(a.y1), a.x2, up(a.y2))
      })
      geo.pivots.forEach((p, i) => {
        const pin = pins[i]
        if (pin) {
          pin.position.y = up(p.y)
          pin.position.z = p.x
        }
      })
    }
    const railTop = up(geo.topY) + railH
    rails.position.y = railTop

    // Zylinder: vom Boden schräg zum unteren Gelenk
    const pivot = geo.pivots[0]
    if (pivot) {
      const x0 = sides[0]!
      const fromZ = -o.length * 0.22
      const fromY = baseH
      const pz = pivot.x
      const py = up(pivot.y)
      const lenTotal = Math.hypot(pz - fromZ, py - fromY)
      const ang = Math.atan2(py - fromY, pz - fromZ)
      for (const [mesh, share] of [
        [cylBody, 0.55],
        [cylRod, 1],
      ] as const) {
        mesh.position.set(x0 + 0.2, fromY + Math.sin(ang) * lenTotal * share * 0.5, fromZ + Math.cos(ang) * lenTotal * share * 0.5)
        mesh.scale.y = lenTotal * share
        mesh.rotation.set(Math.PI / 2 - ang, 0, 0)
      }
    }
    return railTop
  }

  setLift(0)
  return { group, setLift }
}

/* ------------------------------------------------------------------ */
/* HU-Plakette als Medaille                                            */
/* ------------------------------------------------------------------ */

function plaketteTextures(year: number) {
  const size = 1024
  const p = plaketteFor(year)
  const make = (kind: 'color' | 'bump') => {
    const c = document.createElement('canvas')
    c.width = c.height = size
    const g = c.getContext('2d')!
    const mid = size / 2
    g.fillStyle = kind === 'color' ? p.color : '#000'
    g.fillRect(0, 0, size, size)
    const ink = kind === 'color' ? (p.text === '#fff' ? '#f7f3ea' : '#14141c') : '#fff'
    g.strokeStyle = ink
    g.fillStyle = ink
    g.lineWidth = 6
    // Innenring
    g.beginPath()
    g.arc(mid, mid, size * 0.2, 0, Math.PI * 2)
    g.stroke()
    // Trennstriche
    for (let m = 0; m < 12; m++) {
      const a = ((m + 0.5) / 12) * Math.PI * 2 - Math.PI / 2
      g.beginPath()
      g.moveTo(mid + Math.cos(a) * size * 0.215, mid + Math.sin(a) * size * 0.215)
      g.lineTo(mid + Math.cos(a) * size * 0.47, mid + Math.sin(a) * size * 0.47)
      g.stroke()
    }
    // Monate
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `600 ${size * 0.095}px "Archivo Variable", "Archivo", sans-serif`
    for (let m = 1; m <= 12; m++) {
      const a = (m / 12) * Math.PI * 2 - Math.PI / 2
      g.fillText(String(m), mid + Math.cos(a) * size * 0.345, mid + Math.sin(a) * size * 0.345)
    }
    // Jahr
    g.font = `700 ${size * 0.15}px "Archivo Variable", "Archivo", sans-serif`
    g.fillText(String(year).slice(-2), mid, mid + size * 0.012)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = kind === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace
    tex.anisotropy = 8
    return tex
  }
  return { map: make('color'), bump: make('bump'), info: p }
}

export interface Medal3D {
  group: THREE.Group
  /** die bedruckte Scheibe – um z drehen, damit der fällige Monat oben steht */
  face: THREE.Mesh
  info: ReturnType<typeof plaketteFor>
}

export function createPlakette(year: number, radius = 1): Medal3D {
  const group = new THREE.Group()
  const thickness = radius * 0.16
  // Profil einer Münze mit gerundetem Rand (LatheGeometry dreht um y → danach kippen)
  const pts: THREE.Vector2[] = []
  const r = radius
  const e = thickness / 2
  pts.push(new THREE.Vector2(0, -e))
  for (let i = 0; i <= 12; i++) {
    const a = -Math.PI / 2 + (i / 12) * Math.PI
    pts.push(new THREE.Vector2(r - e + Math.cos(a) * e, Math.sin(a) * e))
  }
  pts.push(new THREE.Vector2(0, e))
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 128), brushedSteel({ roughness: 0.2, side: THREE.DoubleSide }))
  body.rotation.x = Math.PI / 2
  group.add(body)

  const tex = plaketteTextures(year)
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.9, 128),
    new THREE.MeshPhysicalMaterial({
      map: tex.map,
      bumpMap: tex.bump,
      bumpScale: 1.6,
      roughness: 0.38,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      metalness: 0.05,
    }),
  )
  face.position.z = e + 0.002
  group.add(face)

  const back = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.9, 96), anthracitePaint())
  back.rotation.y = Math.PI
  back.position.z = -e - 0.002
  group.add(back)

  return { group, face, info: tex.info }
}
