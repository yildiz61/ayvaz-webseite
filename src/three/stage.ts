import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { gsap } from 'gsap'

/**
 * Eine einzige WebGL-Leinwand für die ganze Seite.
 * Jede 3D-Szene ist eine „View“, die nur im Rechteck ihres DOM-Elements gezeichnet wird
 * (Scissor-Test). Unsichtbare Views kosten nichts. So bleibt es bei genau einem WebGL-Kontext.
 */

export interface FrameContext {
  time: number
  delta: number
  rect: DOMRect
  viewportWidth: number
  viewportHeight: number
  /** Zeiger relativ zur Bildschirmmitte, -1 … 1 */
  pointer: THREE.Vector2
}

export interface ViewHandle {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  /** vor jedem Bild – Animation, Kamerafahrt, Projektion von HTML-Labels */
  update?: (ctx: FrameContext) => void
  /** passt die Kamera an das Seitenverhältnis an (Standard: aspect setzen) */
  resize?: (width: number, height: number) => void
  dispose?: () => void
}

interface View extends ViewHandle {
  el: HTMLElement
  order: number
  lastW: number
  lastH: number
}

export class Stage {
  readonly renderer: THREE.WebGLRenderer
  readonly environment: THREE.Texture
  readonly pointer = new THREE.Vector2()
  private readonly views = new Set<View>()
  private readonly timer = new THREE.Timer()
  private width = 0
  private height = 0
  private slowFrames = 0
  private dpr: number
  private hadVisible = false

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.autoClear = false
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.outputColorSpace = THREE.SRGBColorSpace

    const small = Math.min(window.innerWidth, window.innerHeight) < 700
    this.dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75)
    this.renderer.setPixelRatio(this.dpr)

    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    pmrem.dispose()

    this.resize()
    window.addEventListener('resize', this.onResize, { passive: true })
    window.addEventListener('pointermove', this.onPointer, { passive: true })
    gsap.ticker.add(this.tick)
  }

  add(el: HTMLElement, handle: ViewHandle, order = 0): () => void {
    handle.scene.environment ??= this.environment
    const view: View = { ...handle, el, order, lastW: 0, lastH: 0 }
    this.views.add(view)
    return () => {
      this.views.delete(view)
      view.dispose?.()
    }
  }

  /** Kompiliert die Shader einer Szene vorab, damit beim ersten Sichtbarwerden nichts ruckelt. */
  warmup(handle: ViewHandle) {
    handle.scene.environment ??= this.environment
    this.renderer.compile(handle.scene, handle.camera)
  }

  private onPointer = (e: PointerEvent) => {
    this.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1)
  }

  private onResize = () => this.resize()

  private resize() {
    const w = window.innerWidth
    const h = window.innerHeight
    // Mobile Browser ändern beim Scrollen die Höhe (Adressleiste). Schrumpft nur die Höhe,
    // bleibt der größere Puffer einfach stehen – kein teures Neuanlegen mitten im Scrollen.
    const widthChanged = w !== this.width
    if (!widthChanged && h <= this.height) return
    this.width = w
    this.height = widthChanged ? h : Math.max(h, this.height)
    this.renderer.setSize(this.width, this.height, false)
    const canvas = this.renderer.domElement
    canvas.style.width = `${this.width}px`
    canvas.style.height = `${this.height}px`
  }

  private tick = () => {
    if (document.hidden) return
    this.timer.update()
    const delta = Math.min(this.timer.getDelta(), 1 / 20)
    const time = this.timer.getElapsed()
    const vw = window.innerWidth
    const vh = window.innerHeight
    const r = this.renderer

    const visible: { view: View; rect: DOMRect }[] = []
    for (const view of this.views) {
      const rect = view.el.getBoundingClientRect()
      if (rect.width < 2 || rect.height < 2) continue
      if (rect.bottom < -40 || rect.top > vh + 40 || rect.right < 0 || rect.left > vw) continue
      visible.push({ view, rect })
    }

    if (!visible.length) {
      if (this.hadVisible) {
        r.setScissorTest(false)
        r.clear()
        this.hadVisible = false
      }
      return
    }
    this.hadVisible = true

    const t0 = performance.now()
    r.setScissorTest(false)
    r.clear()
    r.setScissorTest(true)

    visible.sort((a, b) => a.view.order - b.view.order)
    for (const { view, rect } of visible) {
      const w = Math.round(rect.width)
      const h = Math.round(rect.height)
      if (w !== view.lastW || h !== view.lastH) {
        view.lastW = w
        view.lastH = h
        if (view.resize) view.resize(w, h)
        else {
          view.camera.aspect = w / h
          view.camera.updateProjectionMatrix()
        }
      }
      view.update?.({ time, delta, rect, viewportWidth: vw, viewportHeight: vh, pointer: this.pointer })
      const x = Math.round(rect.left)
      const y = Math.round(this.height - rect.bottom)
      r.setViewport(x, y, w, h)
      r.setScissor(x, y, w, h)
      r.clearDepth()
      r.render(view.scene, view.camera)
    }

    this.adapt(performance.now() - t0)
  }

  /** Senkt die Auflösung, wenn das Gerät dauerhaft zu langsam ist. */
  private adapt(ms: number) {
    if (this.dpr <= 1) return
    this.slowFrames = ms > 22 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1)
    if (this.slowFrames > 45) {
      this.dpr = Math.max(1, this.dpr - 0.25)
      this.renderer.setPixelRatio(this.dpr)
      this.renderer.setSize(this.width, this.height, false)
      this.slowFrames = 0
    }
  }
}

let stage: Stage | undefined

export function supportsWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

export function getStage(): Stage {
  if (stage) return stage
  const canvas = document.createElement('canvas')
  canvas.className = 'webgl'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.prepend(canvas)
  stage = new Stage(canvas)
  return stage
}
