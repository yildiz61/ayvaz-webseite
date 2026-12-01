<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { prefersReducedMotion } from '@/composables/usePrefersReducedMotion'
import { initSmoothScroll, lockScroll } from '@/composables/useSmoothScroll'
import { ScrollTrigger } from '@/composables/motion'
import { webglAvailable } from '@/three/support'
import CursorLight from './components/ui/CursorLight.vue'
import AppHeader from './components/AppHeader.vue'
import HeroSection from './components/HeroSection.vue'
import PlaketteSection from './components/PlaketteSection.vue'
import ServicesSection from './components/ServicesSection.vue'
import LiftSection from './components/LiftSection.vue'
import ProcessSection from './components/ProcessSection.vue'
import StationSection from './components/StationSection.vue'
import ContactSection from './components/ContactSection.vue'
import CtaSection from './components/CtaSection.vue'
import AppFooter from './components/AppFooter.vue'
import LegalDialog from './components/LegalDialog.vue'

// Intro nur mit 3D, ohne reduzierte Bewegung und wenn nicht direkt ein Abschnitt verlinkt wurde
const deepLink = location.hash.length > 1 && location.hash !== '#top'
const playIntro = !prefersReducedMotion() && webglAvailable() && !deepLink
const revealed = ref(false)
const legal = ref<InstanceType<typeof LegalDialog> | null>(null)

function onRevealed() {
  revealed.value = true
  lockScroll(false)
  requestAnimationFrame(() => ScrollTrigger.refresh())
}

onMounted(() => {
  initSmoothScroll()
  if (playIntro) {
    window.scrollTo(0, 0)
    lockScroll(true)
  }
  // Nach dem Laden von Schriften und Bildern Scroll-Positionen neu vermessen
  document.fonts?.ready.then(() => ScrollTrigger.refresh())
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true })
})
</script>

<template>
  <div class="backdrop" aria-hidden="true"></div>
  <CursorLight />
  <AppHeader :visible="revealed" />
  <main>
    <HeroSection :play-intro="playIntro" @revealed="onRevealed" />
    <PlaketteSection />
    <ServicesSection />
    <LiftSection />
    <ProcessSection />
    <StationSection />
    <ContactSection />
    <CtaSection />
  </main>
  <AppFooter @legal="(p) => legal?.open(p)" />
  <LegalDialog ref="legal" />
</template>
