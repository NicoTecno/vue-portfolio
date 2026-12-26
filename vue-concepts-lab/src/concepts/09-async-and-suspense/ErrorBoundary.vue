<script setup lang="ts">
import { onErrorCaptured, ref } from 'vue'

const error = ref<Error | null>(null)

defineSlots<{
  default(): unknown
  fallback?(props: { error: Error; reset: () => void }): unknown
}>()

onErrorCaptured((captured) => {
  error.value = captured instanceof Error ? captured : new Error(String(captured))
  // `false` corta la propagación: el error queda contenido en este boundary.
  return false
})

function reset() {
  error.value = null
}
</script>

<template>
  <slot v-if="!error" />
  <slot v-else name="fallback" :error="error" :reset="reset">
    <div class="stack" role="alert">
      <span class="badge badge--danger">{{ error.message }}</span>
      <button type="button" class="btn" @click="reset">Reintentar</button>
    </div>
  </slot>
</template>
