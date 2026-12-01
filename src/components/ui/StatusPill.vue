<script setup lang="ts">
import { useOpeningStatus } from '@/composables/useOpeningStatus'

const status = useOpeningStatus()
</script>

<template>
  <p class="status" :class="`status--${status.state}`" aria-live="polite">
    <span class="status__dot" aria-hidden="true"></span>
    <span class="status__label">{{ status.label }}</span>
    <span v-if="status.detail" class="status__detail">{{ status.detail }}</span>
  </p>
</template>

<style scoped>
.status {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.2em 0.7em;
  font-size: 0.85rem;
  letter-spacing: 0.02em;
  color: var(--glaze-2);
}

.status__label {
  color: var(--porcelain);
  font-weight: 500;
}

.status__dot {
  position: relative;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--off);
}

.status--open .status__dot {
  background: var(--ok);
  box-shadow: 0 0 12px 2px rgba(126, 224, 168, 0.5);
}

.status--break .status__dot {
  background: var(--warn);
}

.status--open .status__dot::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: inherit;
  animation: ping 2.2s cubic-bezier(0, 0, 0.2, 1) infinite;
}

@keyframes ping {
  75%,
  100% {
    transform: scale(2.8);
    opacity: 0;
  }
}
</style>
