<script setup lang="ts">
import { ref } from 'vue'
import AppTab from './AppTab.vue'
import AppTabPanel from './AppTabPanel.vue'
import AppTabs from './AppTabs.vue'
import ScopeBadge from './ScopeBadge.vue'
import ScopeProvider from './ScopeProvider.vue'

const active = ref('overview')
const outerName = ref('exterior')
</script>

<template>
  <div class="stack">
    <section class="panel stack">
      <h2>Compound component: Tabs</h2>
      <AppTabs v-model="active">
        <template #tabs>
          <AppTab id="overview">Resumen</AppTab>
          <AppTab id="activity">Actividad</AppTab>
          <AppTab id="settings">Ajustes</AppTab>
        </template>

        <AppTabPanel id="overview">
          <p>Las pestañas no reciben props del contenedor: leen su contexto inyectado.</p>
        </AppTabPanel>
        <AppTabPanel id="activity">
          <p>Con <code>v-show</code>, lo que escribas acá sobrevive al cambiar de pestaña.</p>
          <input
            class="input"
            placeholder="Probá escribir y cambiar de pestaña"
            aria-label="Campo de prueba"
          />
        </AppTabPanel>
        <AppTabPanel id="settings">
          <p>Navegá con las flechas ← →, Home y End (patrón WAI-ARIA).</p>
        </AppTabPanel>
      </AppTabs>
      <p class="muted">
        Pestaña activa en el padre (v-model): <code>{{ active }}</code>
      </p>
    </section>

    <section class="panel stack">
      <h2>El provide más cercano gana</h2>
      <p class="row">Sin provider: <ScopeBadge /></p>
      <ScopeProvider :name="outerName">
        <p class="row">Hijo directo: <ScopeBadge /></p>
        <ScopeProvider name="interior">
          <p class="row">Anidado: <ScopeBadge /></p>
        </ScopeProvider>
      </ScopeProvider>
      <label class="row">
        Renombrar el provider exterior (reactivo):
        <input v-model="outerName" class="input" aria-label="Nombre del provider exterior" />
      </label>
    </section>
  </div>
</template>
