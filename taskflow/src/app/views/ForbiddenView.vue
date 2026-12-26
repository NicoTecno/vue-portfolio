<script setup lang="ts">
import { RouterLink } from 'vue-router'
import EmptyState from '@/shared/ui/EmptyState.vue'
</script>

<template>
  <main class="center">
    <EmptyState
      icon="alert"
      title="No tenés acceso a esta página"
      description="Tu rol no incluye el permiso necesario. Si creés que es un error, pedíselo a quien administra el equipo."
    >
      <template #actions>
        <RouterLink :to="{ name: 'boards' }" class="button-link">Ir a Tableros</RouterLink>
      </template>
    </EmptyState>
  </main>
</template>

<style scoped>
.center {
  display: grid;
  min-height: 100vh;
  padding: var(--space-5);
  place-items: center;
}
</style>
