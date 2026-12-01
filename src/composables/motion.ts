import type { Directive } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { prefersReducedMotion } from './usePrefersReducedMotion'

gsap.registerPlugin(ScrollTrigger, SplitText)

const reduced = prefersReducedMotion()

type WithCleanup = HTMLElement & { __cleanup?: () => void }

/** Überschriften: Zeilen kippen aus der Tiefe nach vorn (SplitText, 3D-rotateX) */
export const vSplit: Directive<HTMLElement, number | undefined> = {
  async mounted(el, binding) {
    if (reduced) return
    el.style.visibility = 'hidden'
    await document.fonts?.ready
    const split = SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      linesClass: 'sl',
      autoSplit: true,
      onSplit(self) {
        el.style.visibility = ''
        return gsap.from(self.lines, {
          yPercent: 115,
          rotateX: -75,
          opacity: 0,
          transformOrigin: '50% 100% -30px',
          duration: 1.5,
          ease: 'expo.out',
          stagger: 0.11,
          delay: (binding.value ?? 0) / 1000,
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        })
      },
    })
    ;(el as WithCleanup).__cleanup = () => split.revert()
  },
  unmounted(el) {
    ;(el as WithCleanup).__cleanup?.()
  },
}

/** Blöcke steigen leicht gekippt aus der Tiefe auf */
export const vRise: Directive<HTMLElement, number | undefined> = {
  mounted(el, binding) {
    if (reduced) return
    const tween = gsap.from(el, {
      y: 70,
      rotateX: -22,
      opacity: 0,
      transformPerspective: 1000,
      transformOrigin: '50% 0%',
      duration: 1.4,
      ease: 'expo.out',
      delay: (binding.value ?? 0) / 1000,
      scrollTrigger: { trigger: el, start: 'top 92%', once: true },
    })
    ;(el as WithCleanup).__cleanup = () => tween.scrollTrigger?.kill()
  },
  unmounted(el) {
    ;(el as WithCleanup).__cleanup?.()
  },
}

/** Karten folgen dem Zeiger räumlich, mit Lichtreflex (--gx/--gy für CSS) */
export const vTilt: Directive<HTMLElement, number | undefined> = {
  mounted(el, binding) {
    if (reduced || window.matchMedia('(hover: none)').matches) return
    const max = binding.value ?? 9
    gsap.set(el, { transformPerspective: 1000 })
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.7, ease: 'power3' })
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.7, ease: 'power3' })
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      ry(x * max)
      rx(-y * max)
      el.style.setProperty('--gx', `${(x + 0.5) * 100}%`)
      el.style.setProperty('--gy', `${(y + 0.5) * 100}%`)
    }
    const leave = () => {
      rx(0)
      ry(0)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    ;(el as WithCleanup).__cleanup = () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  },
  unmounted(el) {
    ;(el as WithCleanup).__cleanup?.()
  },
}

export { gsap, ScrollTrigger, SplitText }
