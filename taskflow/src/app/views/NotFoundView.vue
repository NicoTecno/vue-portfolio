<script setup lang="ts">
import { RouterLink } from 'vue-router'
import EmptyState from '@/shared/ui/EmptyState.vue'
</script>

<template>
  <main class="center">
    <EmptyState
      icon="alert"
      title="No encontramos esa página"
      description="El enlace puede estar roto o la página se movió."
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
