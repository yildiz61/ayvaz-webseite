<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import { site } from '@/config/site'

withDefaults(defineProps<{ size?: 'md' | 'lg'; label?: string; variant?: 'light' | 'line' }>(), {
  size: 'md',
  label: 'Termin vereinbaren',
  variant: 'light',
})
</script>

<template>
  <a
    class="btn termin-btn"
    :class="[`btn--${variant}`, { 'btn--lg': size === 'lg' }]"
    :href="site.terminUrl"
    target="_blank"
    rel="noopener"
  >
    <span>{{ label }}</span>
    <ArrowUpRight class="termin-btn__arrow" aria-hidden="true" />
    <span class="sr-only">(öffnet die Online-Terminbuchung von TÜV NORD in einem neuen Tab)</span>
  </a>
</template>

<style scoped>
.termin-btn__arrow {
  transition: transform 0.5s var(--ease);
}

.termin-btn:hover .termin-btn__arrow {
  transform: translate(3px, -3px);
}
</style>
