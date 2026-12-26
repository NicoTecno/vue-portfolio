<script setup lang="ts">
import { computed, provide } from 'vue'
import { scopeKey } from './scope'

const { name } = defineProps<{ name: string }>()

// `computed(() => name)` mantiene la reactividad de la prop desestructurada.
provide(
  scopeKey,
  computed(() => name),
)
</script>

<template>
  <div class="scope">
    <p class="muted mono">provide → «{{ name }}»</p>
    <slot />
  </div>
</template>

<style scoped>
.scope {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.75rem;
  border: 1px dashed var(--border);
  border-radius: 8px;
}
</style>
