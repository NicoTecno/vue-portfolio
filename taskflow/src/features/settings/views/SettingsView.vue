<script setup lang="ts">
import { PERMISSION_LABELS, PERMISSIONS, ROLE_LABELS, useAuthStore } from '@/features/auth'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseIcon from '@/shared/ui/BaseIcon'
import SimulationPanel from '../components/SimulationPanel.vue'
import ThemePicker from '../components/ThemePicker.vue'

const auth = useAuthStore()
</script>

<template>
  <section class="page" aria-labelledby="settings-title">
    <header class="page__header">
      <div>
        <h1 id="settings-title" class="page__title">Ajustes</h1>
        <p class="page__subtitle">Preferencias de la interfaz y herramientas de la demo.</p>
      </div>
    </header>

    <div class="grid">
      <section class="panel" aria-labelledby="appearance-title">
        <h2 id="appearance-title" class="panel__title">Apariencia</h2>
        <ThemePicker />
      </section>

      <section v-if="auth.user" class="panel" aria-labelledby="account-title">
        <h2 id="account-title" class="panel__title">Tu cuenta</h2>
        <p class="account">
          <strong>{{ auth.user.name }}</strong>
          <span class="account__email">{{ auth.user.email }}</span>
          <BaseBadge tone="info">{{ ROLE_LABELS[auth.user.role] }}</BaseBadge>
        </p>

        <h3 class="panel__subtitle">Qué podés hacer</h3>
        <ul class="permissions">
          <li v-for="permission in PERMISSIONS" :key="permission" class="permissions__item">
            <template v-if="auth.hasPermission(permission)">
              <BaseIcon name="check" class="permissions__icon permissions__icon--yes" />
              <span class="visually-hidden">Podés: </span>
            </template>
            <template v-else>
              <BaseIcon name="x" class="permissions__icon permissions__icon--no" />
              <span class="visually-hidden">No podés: </span>
            </template>
            {{ PERMISSION_LABELS[permission] }}
          </li>
        </ul>
      </section>

      <SimulationPanel />
    </div>
  </section>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(20rem, 1fr));
  gap: var(--space-5);
  align-items: start;
}

.account {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-3);
  align-items: center;
  margin: 0 0 var(--space-4);
}

.account__email {
  color: var(--color-text-muted);
}

.panel__subtitle {
  margin: 0 0 var(--space-3);
  font-size: 0.95rem;
}

.permissions {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: 0;
  margin: 0;
  list-style: none;
}

.permissions__item {
  display: flex;
  gap: var(--space-2);
  align-items: center;
}

.permissions__icon--yes {
  color: var(--color-success);
}

.permissions__icon--no {
  color: var(--color-text-muted);
}
</style>
