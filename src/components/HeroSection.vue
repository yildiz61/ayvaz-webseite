<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Phone } from '@lucide/vue'
import { site } from '@/config/site'
import { photos } from '@/config/photos'
import { useStageView } from '@/composables/useStageView'
import { gsap, SplitText } from '@/composables/motion'
import type { Showroom } from '@/three/scenes/showroom'
import TerminButton from './ui/TerminButton.vue'
import StatusPill from './ui/StatusPill.vue'

const props = defineProps<{ playIntro: boolean }>()
const emit = defineEmits<{ revealed: [] }>()

const stage = ref<HTMLElement | null>(null)
const copy = ref<HTMLElement | null>(null)
const title = ref<HTMLElement | null>(null)
const { handle, failed } = useStageView<Showroom>(
  stage,
  () => import('@/three/scenes/showroom').then((m) => m.createShowroom()),
  { eager: true },
)

type Phase = 'loading' | 'intro' | 'done'
const phase = ref<Phase>(props.playIntro ? 'loading' : 'done')
const lightsOn = ref(!props.playIntro)
let timeline: gsap.core.Timeline | undefined
let fallbackTimer: number | undefined
let revealed = false

function reveal() {
  if (revealed) return
  revealed = true
  phase.value = 'done'
  lightsOn.value = true
  emit('revealed')
  animateCopy()
}

async function animateCopy() {
  const el = copy.value
  if (!el) return
  el.classList.add('is-in')
  if (!props.playIntro) return
  await document.fonts?.ready
  if (title.value) {
    const split = SplitText.create(title.value, { type: 'lines', mask: 'lines', linesClass: 'sl' })
    gsap.from(split.lines, {
      yPercent: 115,
      rotateX: -80,
      opacity: 0,
      transformOrigin: '50% 100% -30px',
      duration: 1.8,
      ease: 'expo.out',
      stagger: 0.12,
    })
  }
  gsap.from(el.querySelectorAll('.hero__fade'), {
    y: 30,
    rotateX: -30,
    opacity: 0,
    transformPerspective: 900,
    duration: 1.5,
    ease: 'expo.out',
    stagger: 0.1,
    delay: 0.35,
  })
}

function skip() {
  if (timeline) timeline.progress(1)
  else {
    handle.value?.settle()
    reveal()
  }
}

watch(handle, (view) => {
  if (!view) return
  window.clearTimeout(fallbackTimer)
  if (!props.playIntro || revealed) {
    view.settle()
    reveal()
    return
  }
  phase.value = 'intro'
  // erst starten, wenn die ersten Bilder (inkl. Shader-Kompilierung) durch sind
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (revealed) return
      timeline = view.intro({ onLightsOn: () => (lightsOn.value = true), onReveal: reveal })
    }),
  )
})

watch(failed, (f) => f && reveal())

onMounted(() => {
  if (!props.playIntro) return reveal()
  // Falls das 3D-Modell zu lange lädt: Seite trotzdem freigeben
  fallbackTimer = window.setTimeout(() => {
    handle.value?.settle()
    reveal()
  }, 9000)
})

onBeforeUnmount(() => {
  window.clearTimeout(fallbackTimer)
  timeline?.kill()
})
</script>

<template>
  <section id="top" class="hero" :class="[`is-${phase}`, { 'is-lit': lightsOn, 'is-flat': failed }]">
    <div ref="stage" class="hero__stage" aria-hidden="true"></div>
    <div class="hero__veil" aria-hidden="true"></div>

    <!-- Fallback ohne WebGL -->
    <figure v-if="failed" class="hero__photo">
      <img
        :src="photos.pruefstrasse.src"
        :srcset="photos.pruefstrasse.srcset"
        sizes="(min-width: 960px) 40vw, 90vw"
        :width="photos.pruefstrasse.width"
        :height="photos.pruefstrasse.height"
        :alt="photos.pruefstrasse.alt"
        fetchpriority="high"
      />
    </figure>

    <div ref="copy" class="edge hero__copy">
      <div class="hero__frame marks" aria-hidden="true"></div>
      <p class="kicker hero__fade">{{ site.station }}</p>
      <h1 ref="title" class="display hero__title">
        Ihr TÜV<br />
        <em>in Penzberg.</em>
      </h1>
      <p class="lead hero__fade">
        Wir machen die Hauptuntersuchung mit AU, nehmen Umbauten ab und schreiben Gutachten, auch für Oldtimer.
      </p>
      <div class="hero__actions hero__fade">
        <TerminButton size="lg" />
        <a class="btn btn--line btn--lg hero__call" :href="site.phone.href" :aria-label="`Anrufen: ${site.phone.display}`">
          <Phone aria-hidden="true" /> <span class="hero__call-label">{{ site.phone.display }}</span>
        </a>
      </div>
      <StatusPill class="hero__fade" />
    </div>

    <a href="#plakette" class="hero__scroll" aria-label="Weiter nach unten">
      <span>Scrollen</span>
      <i aria-hidden="true"></i>
    </a>

    <!-- Intro-Bedienung -->
    <Transition name="fade">
      <div v-if="phase !== 'done'" class="intro">
        <div v-if="phase === 'loading'" class="intro__orb" aria-hidden="true"></div>
        <p class="intro__note">{{ phase === 'loading' ? 'Einen Moment, die Scheinwerfer gehen gleich an.' : '' }}</p>
        <button type="button" class="intro__skip" @click="skip">Überspringen</button>
      </div>
    </Transition>
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  min-height: 100vh;
  min-height: 100svh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding-block: calc(var(--header-h) + 4vh) 12vh;
}

.hero__stage {
  position: absolute;
  inset: 0;
}

/* Vor dem „Licht an“ ist der Hintergrund schwarz */
.hero__veil {
  position: fixed;
  inset: 0;
  z-index: -2;
  background: #020207;
  opacity: 1;
  transition: opacity 2.2s var(--ease);
  pointer-events: none;
}

.is-lit .hero__veil {
  opacity: 0;
}

.hero__copy {
  position: relative;
  z-index: 1;
  display: grid;
  gap: 28px;
  justify-items: start;
}

.hero__copy > * {
  opacity: 0;
}

.hero__copy.is-in > * {
  opacity: 1;
}

.hero__title {
  margin-top: -6px;
}

/* Messrahmen um den Textblock – nur auf großen Schirmen */
.hero__frame {
  display: none;
}

@media (min-width: 900px) {
  .hero__frame {
    display: block;
    position: absolute;
    left: calc(var(--edge) - 34px);
    top: -34px;
    bottom: -30px;
    width: min(41vw, 640px);
    --marks-inset: 0;
    pointer-events: none;
    transition: opacity 1.8s var(--ease) 0.5s;
  }
}

.hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.hero__photo {
  position: absolute;
  right: var(--edge);
  top: 50%;
  width: min(36vw, 480px);
  margin: 0;
  transform: translateY(-50%);
  border-radius: var(--r-lg);
  overflow: hidden;
  box-shadow: 0 0 0 1px var(--line), 0 60px 120px -40px rgba(0, 0, 0, 0.9);
}

.hero__photo img {
  width: 100%;
  aspect-ratio: 3 / 4;
  object-fit: cover;
}

.hero__scroll {
  position: absolute;
  left: 50%;
  bottom: max(24px, env(safe-area-inset-bottom));
  display: grid;
  justify-items: center;
  gap: 10px;
  transform: translateX(-50%);
  font-size: 0.66rem;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  text-decoration: none;
  color: var(--glaze);
  opacity: 0;
  transition: opacity 1.4s var(--ease) 1.2s;
}

.is-done .hero__scroll {
  opacity: 1;
}

.hero__scroll i {
  position: relative;
  width: 1px;
  height: 46px;
  overflow: hidden;
  background: var(--line);
}

.hero__scroll i::after {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--accent);
  animation: drip 2.4s var(--ease) infinite;
}

@keyframes drip {
  0% {
    transform: translateY(-100%);
  }
  60%,
  100% {
    transform: translateY(100%);
  }
}

/* Intro */
.intro {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: grid;
  place-items: center;
  pointer-events: none;
}

.intro__orb {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #fff4dc;
  box-shadow:
    0 0 18px 6px rgba(255, 207, 138, 0.7),
    0 0 80px 30px rgba(255, 207, 138, 0.18);
  animation: breathe 2.6s ease-in-out infinite;
}

.intro__note {
  position: absolute;
  top: calc(50% + 48px);
  font-family: var(--display);
  font-stretch: var(--display-stretch);
  font-size: 1.15rem;
  color: var(--glaze);
}

.intro__skip {
  position: absolute;
  bottom: max(28px, env(safe-area-inset-bottom));
  padding: 10px 4px;
  border: 0;
  background: none;
  font-size: 0.7rem;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: var(--glaze);
  cursor: pointer;
  pointer-events: auto;
  transition: color 0.4s;
}

.intro__skip:hover {
  color: var(--porcelain);
}

@keyframes breathe {
  50% {
    transform: scale(1.35);
    opacity: 0.75;
  }
}

.fade-leave-active {
  transition: opacity 1s var(--ease);
}

.fade-leave-to {
  opacity: 0;
}

@media (max-width: 899px) {
  .hero {
    justify-content: flex-start;
    padding-top: calc(var(--header-h) + 6vh);
  }

  .hero__copy {
    gap: 22px;
  }

  .hero__actions {
    width: 100%;
    flex-wrap: nowrap;
  }

  .hero__actions .termin-btn {
    flex: 1 1 auto;
  }

  .hero__call {
    flex: none;
    width: 62px;
    padding: 0;
  }

  .hero__call-label {
    display: none;
  }

  .hero__copy .lead {
    font-size: 0.98rem;
  }

  .hero__photo {
    position: relative;
    inset: auto;
    width: calc(100% - var(--edge) * 2);
    margin: 40px auto 0;
    transform: none;
  }

  /* Im Intro füllt die Bühne den Schirm, danach sitzt das Auto unten unter dem Text */
  .hero:not(.is-flat) {
    padding-bottom: 40svh;
  }

  .hero__stage {
    top: auto;
    bottom: 0;
    height: 100%;
    transition: height 2.4s var(--ease);
  }

  .hero.is-done .hero__stage {
    height: 44svh;
  }
}
</style>
