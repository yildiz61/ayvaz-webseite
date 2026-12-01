<script setup lang="ts">
import { openingHours, site } from '@/config/site'
import type { LegalPage } from './LegalDialog.vue'

const emit = defineEmits<{ legal: [page: LegalPage] }>()
const year = new Date().getFullYear()
</script>

<template>
  <footer class="footer">
    <div class="edge">
      <p class="footer__mark" aria-hidden="true">AYVAZ</p>

      <div class="footer__grid">
        <div>
          <h3>Station</h3>
          <p>
            {{ site.station }}<br />
            {{ site.address.street }}<br />
            {{ site.address.zip }} {{ site.address.city }}
          </p>
        </div>
        <div>
          <h3>Kontakt</h3>
          <p>
            <a class="text-link" :href="site.phone.href">{{ site.phone.display }}</a><br />
            <a class="text-link" :href="`mailto:${site.email}`">{{ site.email }}</a>
          </p>
        </div>
        <div>
          <h3>Öffnungszeiten</h3>
          <ul class="footer__hours">
            <li v-for="d in openingHours.filter((o) => o.slots.length)" :key="d.day">
              <span>{{ d.short }}</span>
              <span>{{ d.slots.map((s) => `${s.from}–${s.to}`).join(', ') }}</span>
            </li>
          </ul>
        </div>
        <div>
          <h3>Links</h3>
          <ul class="footer__links">
            <li><a class="text-link" :href="site.terminUrl" target="_blank" rel="noopener">Online-Terminbuchung</a></li>
            <li><a class="text-link" :href="site.stationUrl" target="_blank" rel="noopener">Station bei TÜV NORD</a></li>
            <li><a class="text-link" :href="site.mapsUrl" target="_blank" rel="noopener">Google Maps</a></li>
            <li><a class="text-link" :href="site.instagram.url" target="_blank" rel="noopener">Instagram</a></li>
          </ul>
        </div>
      </div>

      <div class="footer__bottom">
        <p>© {{ year }} {{ site.name }}</p>
        <nav aria-label="Rechtliches">
          <button type="button" @click="emit('legal', 'impressum')">Impressum</button>
          <button type="button" @click="emit('legal', 'datenschutz')">Datenschutz</button>
        </nav>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  position: relative;
  padding: clamp(80px, 12vw, 160px) 0 32px;
  border-top: 1px solid var(--line);
  font-size: 0.92rem;
  color: var(--glaze-2);
  overflow: hidden;
}

.footer__mark {
  font-family: var(--display);
  font-stretch: var(--display-stretch);
  font-size: clamp(3.4rem, 17vw, 15rem);
  font-weight: 800;
  line-height: 0.85;
  letter-spacing: 0.04em;
  color: transparent;
  background: linear-gradient(180deg, rgba(236, 233, 227, 0.22), rgba(236, 233, 227, 0.02));
  -webkit-background-clip: text;
  background-clip: text;
  margin-bottom: clamp(40px, 6vw, 80px);
  user-select: none;
}

.footer__grid {
  display: grid;
  gap: 36px;
}

.footer h3 {
  margin-bottom: 14px;
  font-family: var(--sans);
  font-size: 0.68rem;
  font-weight: 500;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: var(--glaze);
}

.footer a {
  overflow-wrap: anywhere;
}

.footer ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 6px;
}

.footer__hours li {
  display: flex;
  gap: 14px;
}

.footer__hours li span:first-child {
  width: 24px;
  color: var(--glaze);
}

.footer__bottom {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 12px;
  margin-top: 64px;
  padding-top: 22px;
  border-top: 1px solid var(--line);
  font-size: 0.8rem;
  color: var(--glaze);
}

.footer__bottom nav {
  display: flex;
  gap: 22px;
}

.footer__bottom button {
  padding: 0;
  border: 0;
  background: none;
  font-size: inherit;
  color: inherit;
  cursor: pointer;
  transition: color 0.4s;
}

.footer__bottom button:hover {
  color: var(--porcelain);
}

@media (min-width: 720px) {
  .footer__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1080px) {
  .footer__grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
