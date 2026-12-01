export interface GearProfile {
  /** Außenkontur gegen den Uhrzeigersinn, um 0/0 zentriert, Zahn 0 zeigt nach +x */
  outline: [number, number][]
  hubRadius: number
  holes: { x: number; y: number; r: number }[]
  pitchRadius: number
  outerRadius: number
}

/** Geometrie eines Zahnrads – Grundlage für das 3D-Extrudieren */
export function gearProfile(teeth: number, module = 1, arcSteps = 3): GearProfile {
  const pitchRadius = (module * teeth) / 2
  const outerRadius = pitchRadius + module * 0.9
  const rootRadius = pitchRadius - module * 1.15
  const pitch = (Math.PI * 2) / teeth
  const rootHalf = pitch * 0.27
  const tipHalf = pitch * 0.15

  const outline: [number, number][] = []
  const at = (r: number, a: number): [number, number] => [r * Math.cos(a), r * Math.sin(a)]
  const arc = (r: number, from: number, to: number) => {
    for (let s = 1; s <= arcSteps; s++) outline.push(at(r, from + ((to - from) * s) / arcSteps))
  }

  outline.push(at(rootRadius, -rootHalf))
  for (let i = 0; i < teeth; i++) {
    const c = i * pitch
    outline.push(at(outerRadius, c - tipHalf))
    arc(outerRadius, c - tipHalf, c + tipHalf)
    outline.push(at(rootRadius, c + rootHalf))
    arc(rootRadius, c + rootHalf, c + pitch - rootHalf)
  }
  outline.pop() // letzter Punkt == erster Punkt

  const count = teeth >= 16 ? 6 : teeth >= 11 ? 5 : 0
  const holes = Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + Math.PI / count
    const r = pitchRadius * 0.56
    return { x: r * Math.cos(a), y: r * Math.sin(a), r: pitchRadius * (count === 6 ? 0.17 : 0.19) }
  })

  return { outline, hubRadius: Math.max(pitchRadius * 0.17, module * 1.1), holes, pitchRadius, outerRadius }
}

export interface GearSpec {
  teeth: number
  /** Richtung (Grad) vom vorherigen Zahnrad zu diesem. Wird beim ersten ignoriert. */
  angle?: number
}

export interface PlacedGear {
  teeth: number
  x: number
  y: number
  /** Startwinkel (Grad), damit die Zähne sauber ineinandergreifen */
  phase: number
  /** +1 / -1 – Drehrichtung im Getriebe */
  dir: 1 | -1
  pitchRadius: number
}

/** Platziert eine Kette ineinandergreifender Zahnräder (gleiches Modul). */
export function placeGearTrain(specs: GearSpec[], module = 1): PlacedGear[] {
  const placed: PlacedGear[] = []
  specs.forEach((spec, i) => {
    const pitchRadius = (module * spec.teeth) / 2
    const prev = placed[i - 1]
    if (!prev) {
      placed.push({ teeth: spec.teeth, x: 0, y: 0, phase: 0, dir: 1, pitchRadius })
      return
    }
    const phi = spec.angle ?? 0
    const rad = (phi * Math.PI) / 180
    const distance = prev.pitchRadius + pitchRadius + module * 0.12
    const prevPitch = 360 / prev.teeth
    const pitch = 360 / spec.teeth
    const tPrev = ((((phi - prev.phase) / prevPitch) % 1) + 1) % 1
    placed.push({
      teeth: spec.teeth,
      x: prev.x + distance * Math.cos(rad),
      y: prev.y + distance * Math.sin(rad),
      phase: phi + 180 - pitch * (0.5 - tPrev),
      dir: prev.dir === 1 ? -1 : 1,
      pitchRadius,
    })
  })
  return placed
}
