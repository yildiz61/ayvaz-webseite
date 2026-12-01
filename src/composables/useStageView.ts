import { onBeforeUnmount, onMounted, ref, shallowRef, type Ref, type ShallowRef } from 'vue'
import type { ViewHandle } from '@/three/stage'
import { webglAvailable } from '@/three/support'

/**
 * Hängt eine 3D-Szene an ein DOM-Element. three.js und die Szene werden erst geladen,
 * wenn die Komponente erscheint (eigener Chunk).
 */
function nearViewport(el: HTMLElement) {
  return new Promise<void>((resolve) => {
    if (!('IntersectionObserver' in window)) return resolve()
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect()
          resolve()
        }
      },
      { rootMargin: '120% 0px' },
    )
    io.observe(el)
  })
}

export function useStageView<T extends ViewHandle>(
  el: Ref<HTMLElement | null>,
  factory: () => Promise<T>,
  { order = 0, eager = false } = {},
): { handle: ShallowRef<T | undefined>; failed: Ref<boolean> } {
  const handle = shallowRef<T>()
  const failed = ref(!webglAvailable())
  let remove: (() => void) | undefined
  let gone = false

  onMounted(async () => {
    if (failed.value || !el.value) return
    // Szenen weiter unten erst laden, wenn sie in die Nähe kommen – das Intro bleibt flüssig
    if (!eager) await nearViewport(el.value)
    if (gone) return
    try {
      const [{ getStage }, view] = await Promise.all([import('@/three/stage'), factory()])
      if (gone || !el.value) return view.dispose?.()
      const stage = getStage()
      stage.warmup(view)
      remove = stage.add(el.value, view, order)
      handle.value = view
    } catch (err) {
      console.error('3D-Szene konnte nicht geladen werden', err)
      failed.value = true
      document.documentElement.classList.add('no-webgl')
    }
  })

  onBeforeUnmount(() => {
    gone = true
    remove?.()
  })

  return { handle, failed }
}
