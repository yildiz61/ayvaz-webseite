<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Check } from '@lucide/vue'
import { useStageView } from '@/composables/useStageView'
import { ScrollTrigger } from '@/composables/motion'
import { photos } from '@/config/photos'
import type { LiftScene, ScreenPoint } from '@/three/scenes/lift'
import HuBadge from './ui/HuBadge.vue'

const checks = [
  { title: 'Beleuchtung & Elektrik', text: 'Funktionieren alle Lampen? Sind die Scheinwerfer richtig eingestellt? Auch die Hupe muss gehen.' },
  { title: 'Räder & Reifen', text: 'Mindestens 1,6 mm Profil, keine Risse, und die Größe muss zu den Papieren passen.' },
  { title: 'Bremsanlage', text: 'Wir sehen uns Scheiben, Beläge und Leitungen an. Wie gut die Bremse greift, misst der Prüfstand.' },
  { title: 'Lenkung & Achsen', text: 'Haben Gelenke und Lager zu viel Spiel? Sind Manschetten gerissen? Dazu kommen Federn und Stoßdämpfer.' },
  { title: 'Unterboden & Rahmen', text: 'Mit der Lampe suchen wir Rost an tragenden Teilen und prüfen Leitungen und Halterungen.' },
  { title: 'Abgasanlage & AU', text: 'Ist die Anlage dicht und sitzt sie fest? Bei der AU messen wir außerdem, was hinten rauskommt.' },
]

const section = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const markers = ref<HTMLElement[]>([])
const active = ref(-1)
const passed = ref(false)
const progress = ref(0)
const nextHu = new Date().getFullYear() + 2

const { handle, failed } = useStageView<LiftScene>(stage, () =>
  import('@/three/scenes/lift').then((m) => m.createLiftScene()),
)

watch(handle, (view) => {
  view?.onProject((points: ScreenPoint[]) => {
    points.forEach((p, i) => {
      const el = markers.value[i]
      if (!el) return
      el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`
      el.style.opacity = p.visible ? '1' : '0'
    })
  })
})

function state(i: number) {
  if (passed.value || i < active.value) return 'done'
  if (i === active.value) return 'active'
  return 'todo'
}

let trigger: ScrollTrigger | undefined
onMounted(() => {
  trigger = ScrollTrigger.create({
    trigger: section.value,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate(self) {
      const p = self.progress
      progress.value = p
      const c = Math.min(1, Math.max(0, (p - 0.34) / (0.92 - 0.34)))
      const a = c <= 0 ? -1 : Math.min(checks.length - 1, Math.floor(c * checks.length))
      if (a !== active.value) active.value = a
      const done = p > 0.93
      if (done !== passed.value) passed.value = done
      handle.value?.setState(p, a, done)
    },
  })
})
onBeforeUnmount(() => trigger?.kill())
</script>

<template>
  <section id="pruefung" ref="section" class="lift" :class="{ 'is-flat': failed }" aria-labelledby="lift-title">
    <div class="lift__sticky">
      <div class="edge lift__grid">
        <div class="lift__copy">
          <p class="kicker">Hauptuntersuchung</p>
          <h2 id="lift-title" class="title">Ab auf <em>die Bühne</em></h2>
          <p class="lead lift__lead">
            Vieles, was bei der HU zählt, sieht man nur von unten. Deshalb fährt bei uns jedes Auto auf die
            Hebebühne. Scrollen Sie weiter, dann sehen Sie, worauf wir achten.
          </p>
          <ol class="lift__list">
            <li v-for="(c, i) in checks" :key="c.title" :class="`is-${state(i)}`">
              <span class="lift__num">
                <Check v-if="state(i) === 'done'" aria-hidden="true" />
                <template v-else>{{ i + 1 }}</template>
              </span>
              <div>
                <strong>{{ c.title }}</strong>
                <p>{{ c.text }}</p>
              </div>
            </li>
          </ol>
        </div>

        <div class="lift__stage-wrap">
          <div ref="stage" class="lift__stage" aria-hidden="true">
            <span
              v-for="(c, i) in checks"
              :key="c.title"
              :ref="(el) => { if (el) markers[i] = el as HTMLElement }"
              class="lift__marker"
              :class="`is-${state(i)}`"
            >{{ i + 1 }}</span>
          </div>
          <img
            v-if="failed"
            class="lift__photo"
            :src="photos.hebebuehne.src"
            :srcset="photos.hebebuehne.srcset"
            sizes="(min-width: 960px) 50vw, 90vw"
            :alt="photos.hebebuehne.alt"
            loading="lazy"
          />

          <div class="lift__passed" :class="{ 'is-shown': passed }" aria-live="polite">
            <HuBadge :year="nextHu" class="lift__badge" />
            <div>
              <strong>Bestanden</strong>
              <span>Plakette drauf, gute Fahrt.</span>
            </div>
          </div>

          <div class="glass lift__caption" aria-live="polite">
            <template v-if="passed">
              <span class="lift__num is-done"><Check aria-hidden="true" /></span>
              <div>
                <strong>Fertig geprüft</strong>
                <p>Bei der echten HU sind es über 150 Punkte, hier sehen Sie nur die wichtigsten.</p>
              </div>
            </template>
            <template v-else-if="active >= 0">
              <span class="lift__num is-active">{{ active + 1 }}</span>
              <div>
                <strong>{{ checks[active]?.title }}</strong>
                <p>{{ checks[active]?.text }}</p>
              </div>
            </template>
            <template v-else>
              <span class="lift__num">↓</span>
              <div>
                <strong>Weiterscrollen</strong>
                <p>Die Bühne fährt hoch.</p>
              </div>
            </template>
          </div>
        </div>
      </div>
      <div class="lift__progress" aria-hidden="true"><span :style="{ transform: `scaleX(${progress})` }"></span></div>
    </div>
  </section>
</template>

<style scoped>
.lift {
  position: relative;
  height: 460vh;
}

.lift__sticky {
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100svh;
  overflow: hidden;
  padding-top: var(--header-h);
}

.lift__grid {
  height: 100%;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  gap: 8px;
  padding-bottom: 20px;
}

.lift__copy {
  display: grid;
  gap: 14px;
  align-content: start;
  padding-top: 8px;
}

.lift__copy .title {
  font-size: clamp(2.4rem, 6vw, 4.6rem);
}

.lift__lead,
.lift__list {
  display: none;
}

.lift__stage-wrap {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.lift__stage {
  position: relative;
  flex: 1;
  min-height: 0;
}

.lift__photo {
  flex: 1;
  min-height: 0;
  width: 100%;
  object-fit: cover;
  border-radius: var(--r-lg);
}

.lift__marker {
  position: absolute;
  left: 0;
  top: 0;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  margin: -13px 0 0 -13px;
  border-radius: 50%;
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--night-deep);
  background: rgba(236, 233, 227, 0.55);
  opacity: 0;
  transition:
    opacity 0.5s,
    background-color 0.5s,
    box-shadow 0.5s;
  will-change: transform;
}

.lift__marker.is-active {
  background: var(--accent);
  box-shadow:
    0 0 0 6px rgba(255, 211, 61, 0.22),
    0 0 30px 6px rgba(255, 211, 61, 0.45);
}

.lift__marker.is-done {
  background: var(--ok);
}

.lift__caption {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  min-height: 104px;
  padding: 18px 20px;
  border-radius: var(--r);
}

.lift__caption strong,
.lift__list strong {
  display: block;
  font-family: var(--display);
  font-stretch: var(--display-stretch);
  font-size: 1.35rem;
  font-weight: 500;
  line-height: 1.15;
}

.lift__caption p,
.lift__list p {
  margin-top: 4px;
  font-size: 0.92rem;
  color: var(--glaze-2);
}

.lift__num {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  flex: none;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px var(--line-strong);
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--glaze-2);
  transition: all 0.5s var(--ease);
}

.lift__num svg {
  width: 15px;
  height: 15px;
}

.lift__num.is-active,
.is-active > .lift__num {
  background: var(--accent);
  color: var(--night-deep);
  box-shadow: 0 0 24px 2px rgba(255, 211, 61, 0.45);
}

.lift__num.is-done,
.is-done > .lift__num {
  background: var(--ok);
  color: var(--night-deep);
  box-shadow: none;
}

.lift__list {
  list-style: none;
  margin: 18px 0 0;
  padding: 0;
  gap: 2px;
}

.lift__list li {
  display: flex;
  gap: 16px;
  padding: 12px 0;
  border-top: 1px solid var(--line);
  opacity: 0.4;
  transition: opacity 0.6s var(--ease);
}

.lift__list li p {
  display: grid;
  grid-template-rows: 0fr;
  overflow: hidden;
  max-height: 0;
  transition: max-height 0.8s var(--ease);
}

.lift__list li.is-active {
  opacity: 1;
}

.lift__list li.is-active p {
  max-height: 6em;
}

.lift__list li.is-done {
  opacity: 0.75;
}

.lift__passed {
  position: absolute;
  top: 4%;
  right: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 22px 10px 10px;
  border-radius: 999px;
  background: var(--porcelain);
  color: var(--night-deep);
  box-shadow: 0 30px 60px -20px rgba(0, 0, 0, 0.7);
  opacity: 0;
  transform: perspective(800px) rotateX(-70deg) scale(0.8);
  transform-origin: 50% 0%;
  transition:
    opacity 0.5s,
    transform 1.1s var(--ease);
}

.lift__passed.is-shown {
  opacity: 1;
  transform: none;
}

.lift__badge {
  width: 52px;
  height: 52px;
}

.lift__passed strong {
  display: block;
  font-family: var(--display);
  font-stretch: var(--display-stretch);
  font-size: 1.5rem;
  line-height: 1;
}

.lift__passed span {
  font-size: 0.82rem;
  color: #4d5066;
}

.lift__progress {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 1px;
  background: var(--line);
}

.lift__progress span {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, var(--tuev), var(--accent));
  transform-origin: left;
}

@media (min-width: 960px) {
  .lift__grid {
    grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.4fr);
    grid-template-rows: 1fr;
    align-items: center;
    gap: 32px;
  }

  .lift__copy {
    padding-top: 0;
  }

  .lift__lead {
    display: block;
  }

  .lift__list {
    display: grid;
  }

  .lift__stage-wrap {
    height: 100%;
  }

  .lift__caption {
    display: none;
  }
}

@media (min-width: 960px) and (max-height: 820px) {
  .lift__lead {
    display: none;
  }
}
</style>
