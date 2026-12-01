<script setup lang="ts">
import { ref } from 'vue'
import { site } from '@/config/site'
import { useStageView } from '@/composables/useStageView'
import { vRise, vSplit, vTilt } from '@/composables/motion'
import TerminButton from './ui/TerminButton.vue'

const services = [
  {
    tag: 'HU',
    title: 'Hauptuntersuchung',
    text: 'Pflicht alle zwei Jahre, bei Neuwagen zum ersten Mal nach drei. Wir prüfen über 150 Punkte, darunter Bremsen, Lenkung, Licht und Rost.',
  },
  {
    tag: 'AU',
    title: 'Abgasuntersuchung',
    text: 'Gehört zur HU dazu. Wir messen die Abgase von Benzin- und Dieselmotoren und schauen, ob die Abgasanlage dicht ist.',
  },
  {
    tag: 'Umbau',
    title: 'Änderungsabnahmen',
    text: 'Neue Felgen, Tieferlegung oder Anhängerkupplung? Nach unserer Abnahme kann die Zulassungsstelle den Umbau in die Papiere eintragen.',
  },
  {
    tag: 'Gutachten',
    title: 'Vollgutachten',
    text: 'Für Fahrzeuge, die komplett neu begutachtet werden müssen. Das ist zum Beispiel nach einem Import nötig oder wenn Unterlagen fehlen.',
  },
  {
    tag: 'H-Kennzeichen',
    title: 'Oldtimer-Gutachten',
    text: 'Für das H-Kennzeichen muss ein Auto mindestens 30 Jahre alt sein und weitgehend im Originalzustand. Wir sehen uns beides genau an.',
  },
  {
    tag: 'Nachprüfung',
    title: 'Nachprüfung',
    text: 'Bei der HU wurden Mängel gefunden? Lassen Sie sie reparieren und kommen Sie innerhalb eines Monats wieder. Dann prüfen wir nur die beanstandeten Punkte.',
  },
]

const gears = ref<HTMLElement | null>(null)
useStageView(gears, () =>
  import('@/three/scenes/gears').then((m) =>
    m.createGearScene([{ teeth: 18 }, { teeth: 11, angle: 32 }, { teeth: 15, angle: -28 }, { teeth: 9, angle: 50 }]),
  ),
)
</script>

<template>
  <section id="leistungen" class="section services">
    <div class="edge">
      <div class="services__head">
        <div class="services__intro">
          <p v-rise class="kicker">Leistungen</p>
          <h2 v-split class="title">Was wir <em>prüfen</em></h2>
          <p v-rise="120" class="lead">
            Wir sind eine Partnerstation von TÜV NORD. Geprüft wird nach deren Vorgaben, und Sie bekommen dieselbe
            Plakette wie an jeder anderen TÜV-NORD-Station.
          </p>
        </div>
        <div ref="gears" class="services__gears" aria-hidden="true"></div>
      </div>

      <ul class="services__grid">
        <li v-for="(s, i) in services" :key="s.title" v-rise="(i % 3) * 110">
          <article v-tilt class="glass sheen service">
            <div class="service__top">
              <span class="service__index">{{ String(i + 1).padStart(2, '0') }}</span>
              <span class="service__tag">{{ s.tag }}</span>
            </div>
            <h3>{{ s.title }}</h3>
            <p>{{ s.text }}</p>
          </article>
        </li>
      </ul>

      <div v-rise class="services__limits">
        <p>
          Fahrzeuge bis <strong>{{ site.limits.weight }}</strong> und <strong>{{ site.limits.height }}</strong> Höhe
        </p>
        <TerminButton />
      </div>
    </div>
  </section>
</template>

<style scoped>
.services__head {
  display: grid;
  gap: 24px;
  align-items: center;
  margin-bottom: clamp(48px, 7vw, 96px);
}

.services__intro {
  display: grid;
  gap: 28px;
  justify-items: start;
}

.services__gears {
  width: 100%;
  height: clamp(240px, 34vw, 460px);
}

.services__grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 18px;
}

.service {
  height: 100%;
  padding: clamp(26px, 3vw, 40px);
  display: grid;
  align-content: start;
  gap: 14px;
  transform-style: preserve-3d;
}

.service__top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 18px;
}

.service__index {
  font-family: var(--display);
  font-stretch: var(--display-stretch);
  font-size: 1.4rem;
  color: var(--accent);
}

.service__tag {
  font-size: 0.66rem;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--glaze);
}

.service h3 {
  font-size: clamp(1.35rem, 1.75vw, 1.7rem);
  font-stretch: 108%;
  hyphens: auto;
  overflow-wrap: break-word;
  transform: translateZ(30px);
}

.service p {
  font-size: 0.98rem;
  color: var(--glaze-2);
  transform: translateZ(18px);
}

.services__limits {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-top: 48px;
  padding-top: 32px;
  border-top: 1px solid var(--line);
}

.services__limits p {
  font-family: var(--display);
  font-stretch: var(--display-stretch);
  font-size: clamp(1.4rem, 2.4vw, 1.9rem);
  color: var(--glaze-2);
}

.services__limits strong {
  font-weight: 500;
  color: var(--porcelain);
}

@media (min-width: 720px) {
  .services__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1080px) {
  .services__head {
    grid-template-columns: 1.1fr 0.9fr;
  }

  .services__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
