<script setup lang="ts">
import { onErrorCaptured, ref, watch } from 'vue'
import BaseButton from './BaseButton.vue'

const { resetKey } = defineProps<{
  /** Cuando cambia (p. ej. la ruta), el boundary se limpia solo y vuelve a intentar renderizar. */
  resetKey?: string | number
}>()

defineSlots<{
  default(): unknown
  fallback?(props: { error: Error; reset: () => void }): unknown
}>()

const error = ref<Error | null>(null)

onErrorCaptured((captured) => {
  error.value = captured instanceof Error ? captured : new Error(String(captured))
  console.error('[ErrorBoundary]', captured)
  // `false` corta la propagación: el error queda contenido acá y no llega al handler global.
  return false
})

function reset() {
  error.value = null
}

watch(() => resetKey, reset)
</script>

<template>
  <slot v-if="!error" />
  <slot v-else name="fallback" :error="error" :reset="reset">
    <div class="boundary" role="alert">
      <h2 class="boundary__title">Algo salió mal</h2>
      <p class="boundary__message">{{ error.message }}</p>
      <BaseButton @click="reset">Reintentar</BaseButton>
    </div>
  </slot>
</template>

<style scoped>
.boundary {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-4);
  background: var(--color-danger-soft);
  border: 1px solid var(--color-danger);
  border-radius: var(--radius-md);
}

.boundary__title {
  margin: 0;
  font-size: 1.05rem;
}

.boundary__message {
  margin: 0;
  color: var(--color-text-muted);
}
</style>
