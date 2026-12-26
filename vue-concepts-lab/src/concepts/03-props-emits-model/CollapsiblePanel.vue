<script setup lang="ts">
import { useId } from 'vue'

defineProps<{ title: string }>()

// Modelo con nombre: <CollapsiblePanel v-model:open="isOpen" />. Admite varios por componente.
const open = defineModel<boolean>('open', { default: false })

const panelId = useId()
</script>

<template>
  <section class="panel">
    <h3>
      <button
        type="button"
        class="btn trigger"
        :aria-expanded="open"
        :aria-controls="panelId"
        @click="open = !open"
      >
        {{ open ? '▾' : '▸' }} {{ title }}
      </button>
    </h3>
    <div v-show="open" :id="panelId" class="content">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.trigger {
  width: 100%;
  text-align: left;
}

.content {
  margin-top: 0.75rem;
}
</style>
