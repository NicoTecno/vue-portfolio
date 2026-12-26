<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
import { registry } from '@/shell/registry'
</script>

<template>
  <div class="shell">
    <header class="shell__header">
      <RouterLink to="/" class="shell__brand">
        <span aria-hidden="true">◆</span> Vue Concepts Lab
      </RouterLink>
      <span class="muted">{{ registry.length }} conceptos · Vue 3 + TypeScript</span>
    </header>
    <main class="shell__main">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.shell__header {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.75rem 1.25rem;
  background: color-mix(in srgb, var(--surface) 88%, transparent);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border);
}

.shell__brand {
  font-weight: 700;
  color: var(--text);
  text-decoration: none;
}

.shell__main {
  max-width: 1000px;
  margin: 0 auto;
  padding: 1.5rem 1.25rem 4rem;
}
</style>
