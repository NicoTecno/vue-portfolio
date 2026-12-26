<script setup lang="ts">
import { RouterView } from 'vue-router'
import BaseIcon from '@/shared/ui/BaseIcon'
</script>

<template>
  <div class="auth">
    <main class="auth__card">
      <p class="auth__brand">
        <BaseIcon name="board" :size="26" />
        TaskFlow
      </p>
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.auth {
  display: grid;
  min-height: 100vh;
  padding: var(--space-5);
  place-items: center;
}

.auth__card {
  width: 100%;
  max-width: 28rem;
  padding: var(--space-6);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
}

.auth__brand {
  display: flex;
  gap: var(--space-2);
  align-items: center;
  margin: 0 0 var(--space-5);
  font-size: 1.3rem;
  font-weight: 700;
}
</style>
