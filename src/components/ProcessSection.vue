<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { site } from '@/config/site'
import { useStageView } from '@/composables/useStageView'
import { ScrollTrigger, vRise, vSplit } from '@/composables/motion'

const steps = [
  { title: 'Termin buchen', text: 'Online bei TÜV NORD oder telefonisch direkt bei uns.' },
  { title: 'Vorbeikommen', text: `${site.address.street} in ${site.address.city}. Den Fahrzeugschein nicht vergessen.` },
  { title: 'Prüfung', text: 'Fragen Sie ruhig nach. Wir erklären Ihnen, was wir gefunden haben und was es bedeutet.' },
  {
    title: 'Plakette & Bericht',
    text: 'Ist alles in Ordnung, kommt die neue Plakette aufs Kennzeichen. Den Prüfbericht nehmen Sie gleich mit.',
  },
]

const list = ref<HTMLElement | null>(null)
const gears = ref<HTMLElement | null>(null)
const fill = ref(0)

useStageView(gears, () =>
  import('@/three/scenes/gears').then((m) =>
    m.createGearScene([{ teeth: 22 }, { teeth: 10, angle: -38 }, { teeth: 14, angle: 24 }], { x: -0.35, y: -0.6 }),
  ),
)

let trigger: ScrollTrigger | undefined
onMounted(() => {
  trigger = ScrollTrigger.create({
    trigger: list.value,
    start: 'top 70%',
    end: 'bottom 55%',
    onUpdate: (self) => (fill.value = self.progress),
  })
})
onBeforeUnmount(() => trigger?.kill())
</script>

<template>
  <section id="ablauf" class="section process">
    <div class="edge process__grid">
      <div class="process__head">
        <p v-rise class="kicker">Ablauf</p>
        <h2 v-split class="title">So läuft <em>die HU</em> ab</h2>
        <p v-rise="120" class="lead">Vier Schritte, dann haben Sie Ihre neue Plakette. Wenn etwas unklar ist, fragen Sie einfach.</p>
        <div ref="gears" class="process__gears" aria-hidden="true"></div>
        <div v-rise="160" class="glass process__bring">
          <p class="kicker">Bitte mitbringen</p>
          <p>
            Den Fahrzeugschein (Zulassungsbescheinigung Teil I). Für Änderungsabnahmen außerdem die Teilegutachten
            oder ABE der verbauten Teile.
          </p>
        </div>
      </div>

      <ol ref="list" class="process__steps" :style="{ '--fill': fill }">
        <li
          v-for="(s, i) in steps"
          :key="s.title"
          v-rise="i * 90"
          :class="{ 'is-lit': fill > (i + 0.25) / steps.length }"
        >
          <span class="process__num">{{ i + 1 }}</span>
          <div>
            <h3>{{ s.title }}</h3>
            <p>{{ s.text }}</p>
          </div>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.process__grid {
  display: grid;
  gap: clamp(56px, 8vw, 120px);
}

.process__head {
  display: grid;
  gap: 28px;
  align-content: start;
  justify-items: start;
}

.process__gears {
  width: 100%;
  height: clamp(200px, 26vw, 320px);
  margin-block: -12px;
}

.process__bring {
  display: grid;
  gap: 10px;
  max-width: 520px;
  padding: 24px 28px;
}

.process__bring p:last-child {
  color: var(--glaze-2);
  font-size: 0.95rem;
}

.process__steps {
  --fill: 0;
  position: relative;
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: clamp(40px, 6vw, 72px);
}

.process__steps::before,
.process__steps::after {
  content: '';
  position: absolute;
  left: 31px;
  top: 34px;
  bottom: 34px;
  width: 1px;
  background: var(--line);
}

.process__steps::after {
  background: linear-gradient(var(--accent), var(--tuev));
  box-shadow: 0 0 18px rgba(255, 211, 61, 0.6);
  transform: scaleY(var(--fill));
  transform-origin: top;
}

.process__steps li {
  position: relative;
  z-index: 1;
  display: flex;
  gap: 28px;
}

.process__num {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  flex: none;
  border-radius: 50%;
  background: var(--night);
  box-shadow: inset 0 0 0 1px var(--line-strong);
  font-family: var(--display);
  font-stretch: var(--display-stretch);
  font-size: 1.9rem;
  color: var(--glaze);
  transition:
    color 0.8s var(--ease),
    box-shadow 0.8s var(--ease),
    background-color 0.8s var(--ease);
}

.is-lit .process__num {
  color: var(--night-deep);
  background: var(--porcelain);
  box-shadow:
    0 0 0 8px rgba(255, 211, 61, 0.12),
    0 0 40px 4px rgba(255, 211, 61, 0.35);
}

.process__steps h3 {
  margin-top: 6px;
  font-size: clamp(2rem, 3.4vw, 2.8rem);
}

.process__steps p {
  margin-top: 10px;
  max-width: 44ch;
  color: var(--glaze-2);
}

@media (min-width: 1000px) {
  .process__grid {
    grid-template-columns: 1fr 1fr;
    align-items: start;
  }

  .process__head {
    position: sticky;
    top: calc(var(--header-h) + 40px);
  }
}
</style>
