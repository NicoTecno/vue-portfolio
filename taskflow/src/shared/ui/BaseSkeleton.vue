<script setup lang="ts">
const { width = '100%', height = '1rem' } = defineProps<{
  width?: string
  height?: string
}>()
</script>

<template>
  <span class="skeleton" :style="{ width, height }" aria-hidden="true" />
</template>

<style scoped>
.skeleton {
  display: block;
  background: linear-gradient(
    90deg,
    var(--color-surface-muted) 25%,
    var(--color-border) 37%,
    var(--color-surface-muted) 63%
  );
  background-size: 400% 100%;
  border-radius: var(--radius-sm);
  animation: skeleton-shimmer 1.4s ease infinite;
}

@keyframes skeleton-shimmer {
  from {
    background-position: 100% 50%;
  }

  to {
    background-position: 0 50%;
  }
}
</style>
