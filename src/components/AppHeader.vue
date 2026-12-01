<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { gsap } from 'gsap'
import { site } from '@/config/site'
import { lockScroll } from '@/composables/useSmoothScroll'
import TerminButton from './ui/TerminButton.vue'

defineProps<{ visible: boolean }>()

const links = [
  { href: '#plakette', label: 'Plakette' },
  { href: '#leistungen', label: 'Leistungen' },
  { href: '#pruefung', label: 'Prüfung' },
  { href: '#ablauf', label: 'Ablauf' },
  { href: '#station', label: 'Station' },
  { href: '#kontakt', label: 'Kontakt' },
]

const scrolled = ref(false)
const open = ref(false)
const menu = ref<HTMLElement | null>(null)

const onScroll = () => (scrolled.value = window.scrollY > 40)

watch(open, async (v) => {
  lockScroll(v)
  if (!v) return
  await nextTick()
  const items = menu.value?.querySelectorAll('.menu__link, .menu__foot')
  if (items)
    gsap.from(items, {
      yPercent: 60,
      rotateX: -60,
      opacity: 0,
      transformPerspective: 800,
      transformOrigin: '50% 100%',
      duration: 1.1,
      ease: 'expo.out',
      stagger: 0.06,
    })
})

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <header class="header" :class="{ 'is-scrolled': scrolled && !open, 'is-visible': visible, 'is-open': open }">
    <div class="edge header__inner">
      <a href="#top" class="brand" @click="open = false">
        <span class="brand__name">Ayvaz</span>
        <span class="brand__sub">{{ site.station }}</span>
      </a>

      <nav class="header__nav" aria-label="Hauptnavigation">
        <a v-for="l in links" :key="l.href" :href="l.href">{{ l.label }}</a>
      </nav>

      <div class="header__actions">
        <TerminButton class="header__termin" label="Termin" />
        <button
          type="button"
          class="header__menu"
          :aria-expanded="open"
          aria-controls="menu"
          @click="open = !open"
        >
          <span class="header__menu-label">{{ open ? 'Schließen' : 'Menü' }}</span>
          <span class="header__menu-icon" aria-hidden="true"><i></i><i></i></span>
        </button>
      </div>
    </div>

    <Transition name="menu">
      <div v-if="open" id="menu" ref="menu" class="menu">
        <nav class="edge menu__nav" aria-label="Menü">
          <a
            v-for="(l, i) in links"
            :key="l.href"
            :href="l.href"
            class="menu__link"
            @click="open = false"
          >
            <span class="menu__index">0{{ i + 1 }}</span>{{ l.label }}
          </a>
        </nav>
        <div class="edge menu__foot">
          <TerminButton size="lg" />
          <a class="btn btn--line btn--lg" :href="site.phone.href">{{ site.phone.display }}</a>
        </div>
      </div>
    </Transition>
  </header>
</template>

<style scoped>
.header {
  position: fixed;
  inset: 0 0 auto;
  z-index: 50;
  height: var(--header-h);
  opacity: 0;
  transform: translateY(-12px);
  pointer-events: none;
  transition:
    opacity 1.2s var(--ease),
    transform 1.2s var(--ease),
    background-color 0.6s,
    backdrop-filter 0.6s;
}

.header.is-visible {
  opacity: 1;
  transform: none;
  pointer-events: auto;
}

.header.is-scrolled {
  background: rgba(11, 12, 26, 0.55);
  backdrop-filter: blur(18px) saturate(140%);
  -webkit-backdrop-filter: blur(18px) saturate(140%);
  box-shadow: 0 1px 0 var(--line);
}

.header__inner {
  position: relative;
  z-index: 2;
  height: 100%;
  display: flex;
  align-items: center;
  gap: 32px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 14px;
  text-decoration: none;
  white-space: nowrap;
}

.brand__name {
  font-family: var(--display);
  font-stretch: var(--display-stretch);
  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: 0.32em;
  text-transform: uppercase;
  line-height: 1;
}

.brand__sub {
  font-size: 0.66rem;
  font-weight: 500;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--glaze);
}

.header__nav {
  display: none;
  margin-left: auto;
  gap: 30px;
}

.header__nav a {
  font-size: 0.85rem;
  letter-spacing: 0.04em;
  text-decoration: none;
  color: var(--glaze-2);
  transition: color 0.4s;
}

.header__nav a:hover {
  color: var(--porcelain);
}

.header__actions {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-left: auto;
}

.header__termin {
  display: none;
  min-height: 42px;
  padding: 0.6em 1.25em;
  font-size: 0.85rem;
}

.header__menu {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
  border: 0;
  background: none;
  cursor: pointer;
  font-size: 0.78rem;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}

.header__menu-icon {
  position: relative;
  width: 26px;
  height: 10px;
}

.header__menu-icon i {
  position: absolute;
  left: 0;
  right: 0;
  height: 1px;
  background: currentColor;
  transition: transform 0.6s var(--ease);
}

.header__menu-icon i:first-child {
  top: 0;
}

.header__menu-icon i:last-child {
  bottom: 0;
}

.is-open .header__menu-icon i:first-child {
  transform: translateY(4.5px) rotate(45deg);
}

.is-open .header__menu-icon i:last-child {
  transform: translateY(-4.5px) rotate(-45deg);
}

/* Vollbild-Menü */
.menu {
  position: fixed;
  inset: 0;
  z-index: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: calc(var(--header-h) + 4vh) 0 max(36px, env(safe-area-inset-bottom));
  background:
    radial-gradient(80% 60% at 80% 10%, rgba(56, 66, 140, 0.35), transparent 60%),
    rgba(11, 12, 26, 0.97);
  backdrop-filter: blur(20px);
  overflow-y: auto;
}

.menu__nav {
  display: flex;
  flex-direction: column;
}

.menu__link {
  display: flex;
  align-items: baseline;
  gap: 18px;
  padding: 6px 0;
  font-family: var(--display);
  font-stretch: var(--display-stretch);
  font-size: clamp(2.6rem, 9vw, 4.6rem);
  line-height: 1.1;
  text-decoration: none;
  transition: color 0.4s;
}

.menu__link:hover {
  color: var(--accent);
}

.menu__index {
  font-family: var(--sans);
  font-size: 0.75rem;
  letter-spacing: 0.2em;
  color: var(--glaze);
}

.menu__foot {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding-top: 32px;
}

.menu-enter-active,
.menu-leave-active {
  transition:
    opacity 0.6s var(--ease),
    clip-path 0.9s var(--ease);
}

.menu-enter-from,
.menu-leave-to {
  opacity: 0;
  clip-path: inset(0 0 100% 0);
}

@media (min-width: 640px) {
  .header__termin {
    display: inline-flex;
  }
}

@media (min-width: 1180px) {
  .header__nav {
    display: flex;
  }

  .header__menu {
    display: none;
  }
}

@media (max-width: 420px) {
  .brand__sub {
    display: none;
  }
}
</style>
