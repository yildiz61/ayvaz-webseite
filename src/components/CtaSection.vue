<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Phone } from '@lucide/vue'
import { site } from '@/config/site'
import { useStageView } from '@/composables/useStageView'
import { ScrollTrigger, vRise, vSplit } from '@/composables/motion'
import type { CtaLiftScene } from '@/three/scenes/ctaLift'
import TerminButton from './ui/TerminButton.vue'

const stage = ref<HTMLElement | null>(null)
const payload = ref<HTMLElement | null>(null)
const atTop = ref(false)
const { handle, failed } = useStageView<CtaLiftScene>(stage, () =>
  import('@/three/scenes/ctaLift').then((m) => m.createCtaLift()),
)

let raised = false
let trigger: ScrollTrigger | undefined

function tryRaise() {
  if (raised || !handle.value || !trigger?.isActive) return
  raised = true
  handle.value.raise()
}

watch(handle, (view) => {
  view?.onProject((x, y, top) => {
    const el = payload.value
    if (el) {
      el.style.left = '0'
      el.style.top = '0'
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`
    }
    if (top !== atTop.value) atTop.value = top
  })
  tryRaise()
})

onMounted(() => {
  trigger = ScrollTrigger.create({
    trigger: stage.value,
    start: 'top 70%',
    end: 'bottom top',
    onEnter: tryRaise,
    onEnterBack: tryRaise,
  })
})
onBeforeUnmount(() => trigger?.kill())
</script>

<template>
  <section class="section cta" aria-labelledby="cta-title">
    <div class="edge cta__grid">
      <div class="cta__copy marks">
        <p v-rise class="kicker">Termin vereinbaren</p>
        <h2 id="cta-title" v-split class="title">Wann dürfen wir <em>Ihr Auto anheben?</em></h2>
        <p v-rise="120" class="lead">Den Termin buchen Sie online bei TÜV NORD oder telefonisch bei uns.</p>
        <a v-rise="180" class="cta__phone" :href="site.phone.href">
          <Phone aria-hidden="true" /> {{ site.phone.display }}
        </a>
      </div>

      <div class="cta__rig" :class="{ 'is-flat': failed, 'is-top': atTop }">
        <div ref="stage" class="cta__stage" aria-hidden="true"></div>
        <div ref="payload" class="cta__payload">
          <TerminButton size="lg" />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cta__grid {
  display: grid;
  gap: 40px;
  align-items: center;
}

.cta__copy {
  display: grid;
  gap: 26px;
  justify-items: start;
}

.cta__phone {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font-family: var(--display);
  font-stretch: var(--display-stretch);
  font-size: clamp(1.8rem, 3vw, 2.4rem);
  text-decoration: none;
  transition: color 0.4s;
}

.cta__phone svg {
  width: 22px;
  height: 22px;
  color: var(--accent);
}

.cta__phone:hover {
  color: var(--accent);
}

.cta__rig {
  position: relative;
  width: 100%;
  aspect-ratio: 1.1;
  max-height: 72vh;
}

.cta__stage {
  position: absolute;
  inset: 0;
}

.cta__payload {
  position: absolute;
  left: 50%;
  top: 82%;
  z-index: 2;
  will-change: transform;
  transform: translate(-50%, -100%);
}

.is-top .cta__payload :deep(.btn) {
  animation: glow 2.6s ease-in-out infinite;
}

.cta__rig.is-flat {
  aspect-ratio: auto;
  display: grid;
  place-items: center;
  min-height: 200px;
}

.cta__rig.is-flat .cta__payload {
  position: static;
  transform: none !important;
}

@keyframes glow {
  0%,
  100% {
    box-shadow:
      0 0 0 0 rgba(255, 211, 61, 0.5),
      0 18px 50px -18px rgba(255, 211, 61, 0.55);
  }
  50% {
    box-shadow:
      0 0 0 14px rgba(255, 211, 61, 0),
      0 0 70px 8px rgba(255, 211, 61, 0.45);
  }
}

@media (min-width: 960px) {
  .cta__grid {
    grid-template-columns: 1fr 1fr;
    gap: 64px;
  }
}

@media (max-width: 420px) {
  .cta__payload :deep(.btn--lg) {
    min-height: 54px;
    padding: 0.85em 1.4em;
    font-size: 0.95rem;
  }
}
</style>
