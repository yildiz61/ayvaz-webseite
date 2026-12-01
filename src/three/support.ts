/** Ohne three.js zu laden prüfen, ob 3D möglich ist. `?nowebgl` erzwingt die Fallback-Ansicht. */
let cached: boolean | undefined

export function webglAvailable(): boolean {
  if (cached !== undefined) return cached
  if (new URLSearchParams(location.search).has('nowebgl')) return (cached = false)
  try {
    const c = document.createElement('canvas')
    cached = !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    cached = false
  }
  if (!cached) document.documentElement.classList.add('no-webgl')
  return cached
}
