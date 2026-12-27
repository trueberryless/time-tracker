<script setup lang="ts">
const { decorative = false, size = 28 } = defineProps<{ decorative?: boolean; size?: number }>()
</script>

<template>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 320 320"
    fill="none"
    :width="size"
    :height="size"
    :role="decorative ? undefined : 'img'"
    :aria-label="decorative ? undefined : 'Time Tracker'"
    :aria-hidden="decorative ? 'true' : undefined"
    focusable="false"
  >
    <rect x="24" y="24" width="272" height="272" rx="76" fill="var(--accent)" />
    <g stroke="var(--accent-contrast)" stroke-width="26" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="160" cy="172" r="72" />
      <path d="M160 134v38l24 18M136 72h48" />
    </g>
  </svg>
</template>
