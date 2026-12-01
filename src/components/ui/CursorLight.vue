<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import { prefersReducedMotion } from '@/composables/usePrefersReducedMotion'

// Ein warmer Lichtpunkt folgt dem Zeiger – nur mit Maus, nicht auf Touch-Geräten.
const el = ref<HTMLElement | null>(null)
const enabled = ref(false)
let cleanup: (() => void) | undefined

onMounted(() => {
  if (prefersReducedMotion() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
  enabled.value = true
  requestAnimationFrame(() => {
    const node = el.value
    if (!node) return
    const x = gsap.quickTo(node, 'x', { duration: 0.6, ease: 'power3' })
    const y = gsap.quickTo(node, 'y', { duration: 0.6, ease: 'power3' })
    const move = (e: PointerEvent) => {
      x(e.clientX)
      y(e.clientY)
      node.classList.add('is-on')
      node.classList.toggle('is-link', !!(e.target as HTMLElement).closest('a, button'))
    }
    const leave = () => node.classList.remove('is-on')
    window.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerleave', leave)
    cleanup = () => {
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', leave)
    }
  })
})

onBeforeUnmount(() => cleanup?.())
</script>

<template>
  <div v-if="enabled" ref="el" class="cursor" aria-hidden="true">
    <span class="cursor__halo"></span>
    <span class="cursor__core"></span>
  </div>
</template>

<style scoped>
.cursor {
  position: fixed;
  left: 0;
  top: 0;
  z-index: 90;
  pointer-events: none;
  mix-blend-mode: screen;
  opacity: 0;
  transition: opacity 0.6s var(--ease);
}

.cursor.is-on {
  opacity: 1;
}

.cursor span {
  position: absolute;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  transition:
    width 0.6s var(--ease),
    height 0.6s var(--ease),
    opacity 0.6s var(--ease);
}

.cursor__core {
  width: 7px;
  height: 7px;
  background: #fff4dc;
  box-shadow: 0 0 14px 4px rgba(255, 207, 138, 0.7);
}

.cursor__halo {
  width: 260px;
  height: 260px;
  background: radial-gradient(circle, rgba(255, 207, 138, 0.13), transparent 65%);
}

.cursor.is-link .cursor__core {
  width: 14px;
  height: 14px;
}

.cursor.is-link .cursor__halo {
  width: 120px;
  height: 120px;
}
</style>
