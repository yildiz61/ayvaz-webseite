<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { X, ChevronLeft, ChevronRight } from '@lucide/vue'
import { site } from '@/config/site'
import { photos, type Photo } from '@/config/photos'
import { ScrollTrigger, vRise, vSplit, vTilt } from '@/composables/motion'
import InstagramIcon from './ui/InstagramIcon.vue'

const values = [
  { title: 'Partner von TÜV NORD', text: 'Gleiche Prüfung, gleiche Plakette wie an jeder TÜV-NORD-Station.' },
  { title: 'Feste Ansprechpartner', text: 'Wenn Sie anrufen, sprechen Sie direkt mit uns in der Station.' },
  { title: 'Scherenhebebühne', text: 'Damit kommen wir gut an Achsen, Bremsen und Unterboden.' },
  { title: 'In Penzberg', text: 'An der Bürgermeister-Rummer-Straße 43.' },
]

const gallery: { photo: Photo; caption: string; focus?: string }[] = [
  { photo: photos.unterboden, caption: 'Kontrolle am Unterboden' },
  { photo: photos.buero, caption: 'Unser Büro', focus: '78% 50%' },
  { photo: photos.radkasten, caption: 'Blick in den Radkasten' },
  { photo: photos.hebebuehne, caption: 'Unter der Scherenhebebühne' },
  { photo: photos.felge, caption: 'Bremse und Felge' },
  { photo: photos.nervennahrung, caption: 'Nervennahrung für die Wartezeit' },
]

const STEP = 360 / gallery.length

const ringSection = ref<HTMLElement | null>(null)
const spin = ref<HTMLElement | null>(null)
const items = ref<HTMLElement[]>([])
const front = ref(0)
const dialog = ref<HTMLDialogElement | null>(null)
const current = ref(0)

function openAt(i: number) {
  current.value = i
  dialog.value?.showModal()
}
const step = (d: number) => (current.value = (current.value + d + gallery.length) % gallery.length)

function layout() {
  const first = items.value[0]
  if (!first || !spin.value) return
  const w = first.offsetWidth
  const radius = (w / 2 / Math.tan(Math.PI / gallery.length)) * 1.06
  spin.value.style.setProperty('--ring-r', `${radius}px`)
}

function rotate(progress: number) {
  const rot = -progress * STEP * (gallery.length - 1)
  if (spin.value) spin.value.style.transform = `translateZ(calc(var(--ring-r) * -1)) rotateX(-4deg) rotateY(${rot}deg)`
  let best = 0
  let bestCos = -2
  items.value.forEach((el, i) => {
    const a = ((i * STEP + rot) * Math.PI) / 180
    const c = Math.cos(a)
    el.style.opacity = String(0.18 + 0.82 * Math.max(0, c))
    if (c > bestCos) {
      bestCos = c
      best = i
    }
  })
  if (best !== front.value) front.value = best
}

let trigger: ScrollTrigger | undefined
onMounted(() => {
  layout()
  rotate(0)
  window.addEventListener('resize', layout)
  trigger = ScrollTrigger.create({
    trigger: ringSection.value,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => rotate(self.progress),
  })
})
onBeforeUnmount(() => {
  trigger?.kill()
  window.removeEventListener('resize', layout)
})
</script>

<template>
  <section id="station" class="section station">
    <div class="edge station__intro">
      <div v-rise class="station__photo-wrap">
        <figure v-tilt="6" class="station__photo">
          <img
            :src="photos.weste.src"
            :srcset="photos.weste.srcset"
            sizes="(min-width: 960px) 520px, 88vw"
            :width="photos.weste.width"
            :height="photos.weste.height"
            :alt="photos.weste.alt"
            loading="lazy"
          />
          <figcaption class="station__name">
            <strong>{{ site.owner }}</strong>
            <span>{{ site.name }}</span>
          </figcaption>
        </figure>
      </div>

      <div class="station__copy">
        <p v-rise class="kicker">Die Station</p>
        <h2 v-split class="title">Ihr Prüfer <em>um die Ecke</em></h2>
        <p v-rise="100" class="lead">
          Die {{ site.station }} wird vom {{ site.name }} betrieben, Inhaber ist {{ site.owner }}. Die Station ist
          klein, und Sie haben jedes Mal dieselben Leute vor sich.
        </p>
        <p v-rise="160" class="lead">
          Während Ihr Auto auf der Bühne ist, können Sie im Büro warten. Finden wir einen Mangel, sagen wir Ihnen
          genau, was repariert werden muss.
        </p>
        <dl class="station__values">
          <div v-for="(v, i) in values" :key="v.title" v-rise="i * 80">
            <dt>{{ v.title }}</dt>
            <dd>{{ v.text }}</dd>
          </div>
        </dl>
      </div>
    </div>
  </section>

  <section ref="ringSection" class="ring" aria-label="Einblicke in die Station">
    <div class="ring__sticky">
      <div class="edge ring__head">
        <h2 class="title">Einblicke</h2>
        <a class="ring__insta" :href="site.instagram.url" target="_blank" rel="noopener">
          <InstagramIcon />
          <span>{{ site.instagram.handle }}</span>
        </a>
      </div>

      <div class="ring__scene">
        <div ref="spin" class="ring__spin">
          <button
            v-for="(g, i) in gallery"
            :key="g.caption"
            :ref="(el) => { if (el) items[i] = el as HTMLElement }"
            type="button"
            class="ring__item"
            :style="{ transform: `rotateY(${i * STEP}deg) translateZ(var(--ring-r))` }"
            :aria-label="`Bild vergrößern: ${g.caption}`"
            @click="openAt(i)"
          >
            <img
              :src="g.photo.src"
              :srcset="g.photo.srcset"
              sizes="(min-width: 960px) 340px, 58vw"
              :alt="g.photo.alt"
              :style="g.focus ? { objectPosition: g.focus } : undefined"
              loading="lazy"
            />
          </button>
        </div>
      </div>

      <p class="ring__caption" aria-live="polite">
        <span class="ring__count">{{ String(front + 1).padStart(2, '0') }} / {{ String(gallery.length).padStart(2, '0') }}</span>
        {{ gallery[front]?.caption }}
      </p>
    </div>

    <dialog ref="dialog" class="lightbox" @click.self="dialog?.close()" @keydown.left="step(-1)" @keydown.right="step(1)">
      <figure>
        <img :src="gallery[current]?.photo.src" :srcset="gallery[current]?.photo.srcset" sizes="90vw" :alt="gallery[current]?.photo.alt" />
        <figcaption>{{ gallery[current]?.caption }}</figcaption>
      </figure>
      <button type="button" class="lightbox__btn lightbox__close" aria-label="Schließen" @click="dialog?.close()">
        <X aria-hidden="true" />
      </button>
      <button type="button" class="lightbox__btn lightbox__prev" aria-label="Vorheriges Bild" @click="step(-1)">
        <ChevronLeft aria-hidden="true" />
      </button>
      <button type="button" class="lightbox__btn lightbox__next" aria-label="Nächstes Bild" @click="step(1)">
        <ChevronRight aria-hidden="true" />
      </button>
    </dialog>
  </section>
</template>

<style scoped>
.station__intro {
  display: grid;
  gap: clamp(48px, 7vw, 110px);
  align-items: center;
}

.station__photo-wrap {
  perspective: 1200px;
}

.station__photo {
  position: relative;
  margin: 0;
  border-radius: var(--r-lg);
  overflow: hidden;
  box-shadow:
    0 0 0 1px var(--line),
    0 60px 120px -50px rgba(0, 0, 0, 0.9);
}

.station__photo img {
  width: 100%;
  aspect-ratio: 4 / 5;
  object-fit: cover;
  object-position: 50% 35%;
  filter: saturate(0.85) contrast(1.05);
}

.station__name {
  position: absolute;
  left: 24px;
  bottom: 22px;
  display: grid;
  padding: 14px 20px;
  border-radius: 18px;
  background: rgba(11, 12, 26, 0.6);
  backdrop-filter: blur(12px);
  box-shadow: inset 0 0 0 1px var(--line);
}

.station__name strong {
  font-family: var(--display);
  font-stretch: var(--display-stretch);
  font-size: 1.5rem;
  font-weight: 500;
  line-height: 1.1;
}

.station__name span {
  font-size: 0.72rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--glaze);
}

.station__copy {
  display: grid;
  gap: 24px;
  justify-items: start;
}

.station__values {
  display: grid;
  gap: 0;
  width: 100%;
  margin: 16px 0 0;
}

.station__values > div {
  display: grid;
  gap: 4px;
  padding: 18px 0;
  border-top: 1px solid var(--line);
}

.station__values dt {
  font-family: var(--display);
  font-stretch: var(--display-stretch);
  font-size: 1.45rem;
  line-height: 1.15;
}

.station__values dd {
  margin: 0;
  color: var(--glaze-2);
  font-size: 0.95rem;
}

/* 3D-Karussell */
.ring {
  position: relative;
  height: 360vh;
}

.ring__sticky {
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100svh;
  display: grid;
  grid-template-rows: auto 1fr auto;
  padding: calc(var(--header-h) + 12px) 0 6vh;
  overflow: hidden;
}

.ring__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.ring__insta {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 0.85rem;
  text-decoration: none;
  color: var(--glaze-2);
  transition: color 0.4s;
}

.ring__insta:hover {
  color: var(--accent);
}

.ring__insta svg {
  width: 18px;
  height: 18px;
}

.ring__scene {
  position: relative;
  display: grid;
  place-items: center;
  perspective: 1400px;
  perspective-origin: 50% 45%;
}

.ring__spin {
  --ring-r: 400px;
  position: relative;
  width: clamp(200px, 24vw, 340px);
  aspect-ratio: 3 / 4;
  transform-style: preserve-3d;
  will-change: transform;
}

.ring__item {
  position: absolute;
  inset: 0;
  padding: 0;
  border: 0;
  border-radius: var(--r);
  overflow: hidden;
  background: var(--night);
  cursor: zoom-in;
  backface-visibility: hidden;
  box-shadow:
    0 0 0 1px var(--line),
    0 40px 80px -30px rgba(0, 0, 0, 0.85);
}

.ring__item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.ring__caption {
  display: flex;
  justify-content: center;
  align-items: baseline;
  gap: 16px;
  font-family: var(--display);
  font-stretch: var(--display-stretch);
  font-size: clamp(1.4rem, 2.6vw, 2rem);
  text-align: center;
}

.ring__count {
  font-family: var(--sans);
  font-size: 0.72rem;
  letter-spacing: 0.2em;
  color: var(--glaze);
}

/* Lightbox */
.lightbox {
  width: 100vw;
  height: 100dvh;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: rgba(5, 6, 14, 0.95);
  color: var(--porcelain);
}

.lightbox[open] {
  display: grid;
  place-items: center;
}

.lightbox::backdrop {
  background: transparent;
}

.lightbox figure {
  margin: 0;
  display: grid;
  gap: 14px;
  justify-items: center;
  pointer-events: none;
}

.lightbox img {
  max-width: 92vw;
  max-height: 80dvh;
  width: auto;
  border-radius: var(--r);
}

.lightbox figcaption {
  font-family: var(--display);
  font-stretch: var(--display-stretch);
  font-size: 1.4rem;
}

.lightbox__btn {
  position: absolute;
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border: 0;
  border-radius: 50%;
  background: rgba(236, 233, 227, 0.08);
  cursor: pointer;
}

.lightbox__btn svg {
  width: 20px;
  height: 20px;
}

.lightbox__close {
  top: 16px;
  right: 16px;
}

.lightbox__prev {
  left: 12px;
  top: 50%;
}

.lightbox__next {
  right: 12px;
  top: 50%;
}

@media (min-width: 960px) {
  .station__intro {
    grid-template-columns: 0.85fr 1fr;
  }
}

@media (max-width: 640px) {
  .ring__spin {
    width: 56vw;
  }
}
</style>
