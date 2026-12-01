<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useStageView } from '@/composables/useStageView'
import { ScrollTrigger, vRise, vSplit } from '@/composables/motion'
import { plaketteFor } from '@/utils/hu'
import type { PlaketteScene } from '@/three/scenes/plakette'
import HuBadge from './ui/HuBadge.vue'

// Wer heute zur HU kommt: nächste Prüfung in zwei Jahren, im selben Monat (Zeitzone Penzberg)
const now = new Date()
const parts = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', month: 'numeric', year: 'numeric' }).formatToParts(now)
const month = Number(parts.find((p) => p.type === 'month')?.value ?? now.getMonth() + 1)
const year = Number(parts.find((p) => p.type === 'year')?.value ?? now.getFullYear())
const dueYear = year + 2
const info = plaketteFor(dueYear)
// „rosa“ und „orange“ lassen sich nicht einfach beugen
const colorAdjective = ['rosa', 'orange'].includes(info.name) ? `${info.name}farbene` : `${info.name}e`
const monthName = new Intl.DateTimeFormat('de-DE', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, month - 1, 1)))

const section = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const { handle, failed } = useStageView<PlaketteScene>(stage, () =>
  import('@/three/scenes/plakette').then((m) => m.createPlaketteScene(dueYear, month)),
)

let trigger: ScrollTrigger | undefined
onMounted(() => {
  trigger = ScrollTrigger.create({
    trigger: section.value,
    start: 'top 75%',
    end: 'bottom 60%',
    onUpdate: (self) => handle.value?.setProgress(self.progress),
  })
})
onBeforeUnmount(() => trigger?.kill())
</script>

<template>
  <section id="plakette" ref="section" class="section plakette">
    <div class="edge plakette__grid">
      <div class="plakette__stage-wrap marks">
        <div ref="stage" class="plakette__stage" aria-hidden="true"></div>
        <HuBadge v-if="failed" :year="dueYear" class="plakette__fallback" />
      </div>

      <div class="plakette__copy">
        <p v-rise class="kicker">Die Plakette</p>
        <h2 v-split class="title">So lesen Sie <em>die Plakette</em></h2>
        <p v-rise="120" class="lead">
          Die Zahl oben nennt den Monat der nächsten HU, die Zahl in der Mitte das Jahr. Wer im {{ monthName }}
          {{ year }} zu uns kommt, bekommt eine {{ colorAdjective }} Plakette mit der {{ String(dueYear).slice(-2) }} in
          der Mitte und der {{ month }} oben. Die nächste Prüfung ist dann im {{ monthName }} {{ dueYear }} fällig.
        </p>
        <dl v-rise="200" class="plakette__facts">
          <div>
            <dt>Farbe {{ dueYear }}</dt>
            <dd><span class="plakette__swatch" :style="{ background: info.color }"></span>{{ info.name }}</dd>
          </div>
          <div>
            <dt>Rhythmus</dt>
            <dd>alle 2 Jahre</dd>
          </div>
          <div>
            <dt>Neuwagen</dt>
            <dd>erste HU nach 3 Jahren</dd>
          </div>
        </dl>
      </div>
    </div>
  </section>
</template>

<style scoped>
.plakette__grid {
  display: grid;
  gap: clamp(24px, 5vw, 80px);
  align-items: center;
}

.plakette__stage-wrap {
  position: relative;
}

.plakette__stage {
  width: 100%;
  aspect-ratio: 1;
  max-height: 78vh;
}

.plakette__fallback {
  position: absolute;
  inset: 12%;
  width: 76%;
  height: 76%;
  filter: drop-shadow(0 30px 60px rgba(0, 0, 0, 0.6));
}

.plakette__copy {
  display: grid;
  gap: 28px;
  justify-items: start;
}

.plakette__facts {
  display: grid;
  grid-template-columns: repeat(3, auto);
  gap: 12px 40px;
  margin: 12px 0 0;
  padding-top: 24px;
  border-top: 1px solid var(--line);
}

.plakette__facts dt {
  font-size: 0.68rem;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--glaze);
}

.plakette__facts dd {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 6px 0 0;
  font-family: var(--display);
  font-stretch: var(--display-stretch);
  font-size: 1.5rem;
  line-height: 1.1;
}

.plakette__swatch {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.25);
}

@media (min-width: 960px) {
  .plakette__grid {
    grid-template-columns: 1.05fr 1fr;
  }
}

@media (max-width: 640px) {
  .plakette__facts {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
