<script setup lang="ts">
import { ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import { openingHours, site } from '@/config/site'
import { useOpeningStatus } from '@/composables/useOpeningStatus'
import { vRise, vSplit, vTilt } from '@/composables/motion'
import StatusPill from './ui/StatusPill.vue'
import TerminButton from './ui/TerminButton.vue'

const status = useOpeningStatus()
const mapLoaded = ref(false)

const contacts = [
  { label: 'Telefon', value: site.phone.display, href: site.phone.href },
  { label: 'E-Mail', value: site.email, href: `mailto:${site.email}` },
  { label: 'TÜV NORD Service, kostenlos', value: site.hotline.display, href: site.hotline.href },
  { label: 'Instagram', value: site.instagram.handle, href: site.instagram.url, external: true },
]
</script>

<template>
  <section id="kontakt" class="section contact">
    <div class="edge">
      <div class="contact__head">
        <p v-rise class="kicker">Öffnungszeiten & Kontakt</p>
        <h2 v-split class="title">So erreichen <em>Sie uns</em></h2>
      </div>

      <div class="contact__grid">
        <div v-rise class="contact__hours-wrap">
          <article v-tilt="5" class="hours">
            <header class="hours__head">
              <h3>Öffnungszeiten</h3>
              <StatusPill class="hours__status" />
            </header>
            <dl class="hours__table">
              <div
                v-for="d in openingHours"
                :key="d.day"
                class="hours__row"
                :class="{ 'is-today': d.day === status.today, 'is-closed': !d.slots.length }"
              >
                <dt>{{ d.label }}</dt>
                <dd>
                  <template v-if="d.slots.length">
                    <span v-for="s in d.slots" :key="s.from">{{ s.from }}–{{ s.to }}</span>
                  </template>
                  <span v-else>geschlossen</span>
                </dd>
              </div>
            </dl>
            <p class="hours__note">
              Mit Termin geht’s am schnellsten. Geprüft werden Fahrzeuge bis {{ site.limits.weight }} und
              {{ site.limits.height }} Höhe.
            </p>
          </article>
        </div>

        <div class="contact__side">
          <ul class="contact__list">
            <li v-for="(c, i) in contacts" :key="c.label" v-rise="i * 80">
              <a :href="c.href" :target="c.external ? '_blank' : undefined" :rel="c.external ? 'noopener' : undefined">
                <span class="contact__label">{{ c.label }}</span>
                <span class="contact__value">{{ c.value }}</span>
                <ArrowUpRight class="contact__arrow" aria-hidden="true" />
              </a>
            </li>
          </ul>

          <div v-rise class="glass map">
            <address>
              <span class="kicker">Anfahrt</span>
              <strong>{{ site.address.street }}</strong>
              {{ site.address.zip }} {{ site.address.city }}
            </address>
            <div class="map__frame">
              <iframe
                v-if="mapLoaded"
                :src="site.mapsEmbedUrl"
                title="Karte: TÜV NORD Station Penzberg"
                loading="lazy"
                referrerpolicy="no-referrer-when-downgrade"
              ></iframe>
              <div v-else class="map__consent">
                <p>Die Karte kommt von Google Maps. Sie lädt erst nach einem Klick, vorher werden keine Daten an Google übertragen.</p>
                <button type="button" class="btn btn--line" @click="mapLoaded = true">Karte laden</button>
              </div>
            </div>
            <div class="map__actions">
              <a class="btn btn--line" :href="site.mapsUrl" target="_blank" rel="noopener">Route planen</a>
              <TerminButton />
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.contact__head {
  display: grid;
  gap: 24px;
  margin-bottom: clamp(40px, 6vw, 80px);
}

.contact__grid {
  display: grid;
  gap: 24px;
}

.contact__hours-wrap {
  perspective: 1400px;
}

/* Porzellankarte – hell auf der Nacht */
.hours {
  padding: clamp(26px, 4vw, 48px);
  border-radius: var(--r-lg);
  background:
    radial-gradient(120% 80% at 0% 0%, #fbf9f5 0%, transparent 60%),
    linear-gradient(160deg, #f1eee8, #dcd6cb);
  color: var(--night-deep);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    0 50px 100px -40px rgba(0, 0, 0, 0.85),
    0 0 80px -20px rgba(255, 211, 61, 0.25);
}

.hours__head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
}

.hours__head h3 {
  font-size: clamp(2rem, 3.4vw, 2.8rem);
}

.hours__status {
  color: #4d5066 !important;
}

.hours__status :deep(.status__label) {
  color: var(--night-deep);
}

.hours__table {
  margin: 28px 0 0;
}

.hours__row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 0;
  border-top: 1px solid rgba(11, 12, 26, 0.12);
}

.hours__row dt {
  font-family: var(--display);
  font-stretch: var(--display-stretch);
  font-size: 1.35rem;
  line-height: 1.2;
}

.hours__row dd {
  margin: 0;
  display: grid;
  justify-items: end;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  color: #3a3d52;
}

.hours__row.is-closed dd {
  color: #8a8d9e;
}

.hours__row.is-today dt::after {
  content: 'heute';
  margin-left: 10px;
  padding: 2px 9px;
  border-radius: 999px;
  vertical-align: middle;
  font-family: var(--sans);
  font-size: 0.62rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  background: var(--night-deep);
  color: var(--accent);
}

.hours__row.is-today dd {
  color: var(--night-deep);
  font-weight: 600;
}

.hours__note {
  margin-top: 22px;
  font-size: 0.92rem;
  color: #4d5066;
}

.contact__side {
  display: grid;
  gap: 24px;
  align-content: start;
}

.contact__list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.contact__list a {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 4px 16px;
  padding: 18px 0;
  border-top: 1px solid var(--line);
  text-decoration: none;
}

.contact__label {
  grid-column: 1;
  font-size: 0.7rem;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--glaze);
}

.contact__value {
  grid-column: 1;
  font-family: var(--display);
  font-stretch: var(--display-stretch);
  font-size: clamp(1.5rem, 2.6vw, 2.1rem);
  line-height: 1.15;
  overflow-wrap: anywhere;
  transition: color 0.4s;
}

.contact__arrow {
  grid-column: 2;
  grid-row: 1 / span 2;
  width: 22px;
  height: 22px;
  color: var(--glaze);
  transition:
    transform 0.5s var(--ease),
    color 0.4s;
}

.contact__list a:hover .contact__value {
  color: var(--accent);
}

.contact__list a:hover .contact__arrow {
  color: var(--accent);
  transform: translate(3px, -3px);
}

.map {
  display: grid;
  gap: 18px;
  padding: clamp(22px, 3vw, 32px);
}

.map address {
  display: grid;
  gap: 6px;
  font-style: normal;
  color: var(--glaze-2);
}

.map address strong {
  font-family: var(--display);
  font-stretch: var(--display-stretch);
  font-size: 1.6rem;
  font-weight: 400;
  color: var(--porcelain);
}

.map__frame {
  aspect-ratio: 16 / 10;
  border-radius: var(--r);
  overflow: hidden;
  background:
    radial-gradient(circle at 60% 40%, rgba(91, 127, 255, 0.18), transparent 55%),
    repeating-linear-gradient(45deg, rgba(236, 233, 227, 0.03) 0 14px, transparent 14px 28px);
  box-shadow: inset 0 0 0 1px var(--line);
}

.map__frame iframe {
  width: 100%;
  height: 100%;
  border: 0;
  filter: grayscale(0.4) invert(0.9) hue-rotate(180deg);
}

.map__consent {
  height: 100%;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 16px;
  padding: 24px;
  text-align: center;
  font-size: 0.9rem;
  color: var(--glaze-2);
}

.map__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

@media (max-width: 420px) {
  .hours__row dt {
    font-size: 1.1rem;
  }

  .hours__row.is-today dt::after {
    margin-left: 6px;
    padding: 2px 6px;
  }
}

@media (min-width: 1000px) {
  .contact__grid {
    grid-template-columns: 1fr 1fr;
    gap: 48px;
    align-items: start;
  }
}
</style>
