import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { prefersReducedMotion } from './usePrefersReducedMotion'

gsap.registerPlugin(ScrollTrigger)

let lenis: Lenis | undefined

/** Weiches Scrollen (Lenis) im Takt von GSAP, damit ScrollTrigger und 3D synchron laufen */
export function initSmoothScroll() {
  if (lenis || prefersReducedMotion()) return lenis
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((time) => lenis?.raf(time * 1000))
  gsap.ticker.lagSmoothing(0)

  // Ankerlinks weich anfahren
  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest('a[href^="#"]') as HTMLAnchorElement | null
    if (!a) return
    const id = a.getAttribute('href')!
    const target = id.length > 1 ? document.querySelector<HTMLElement>(id) : document.body
    if (!target) return
    e.preventDefault()
    lenis?.scrollTo(target, { offset: -72, duration: 1.6 })
    history.replaceState(null, '', id)
  })
  return lenis
}

export function lockScroll(locked: boolean) {
  document.documentElement.classList.toggle('is-locked', locked)
  if (locked) lenis?.stop()
  else lenis?.start()
}
