<script setup lang="ts">
import { ref, shallowRef, type Component } from 'vue'
import { createAsyncWidget } from './asyncWidget'
import ErrorBoundary from './ErrorBoundary.vue'
import { userIds } from './fakeApi'
import UserCard from './UserCard.vue'

/* ───── 1. defineAsyncComponent ───── */
const widgetShouldFail = ref(false)
// shallowRef: un componente nunca debe volverse reactivo (Vue lo advierte).
const widget = shallowRef<Component | null>(null)

function loadWidget() {
  widget.value = createAsyncWidget(widgetShouldFail.value)
}

/* ───── 2. Suspense + ErrorBoundary ───── */
const userId = ref(userIds[0] ?? 1)
const forceError = ref(false)
</script>

<template>
  <div class="stack">
    <section class="panel stack">
      <h2>defineAsyncComponent: loading, error y timeout</h2>
      <div class="row">
        <label class="row">
          <input v-model="widgetShouldFail" type="checkbox" />
          Simular falla de carga
        </label>
        <button type="button" class="btn btn-primary" @click="loadWidget">Cargar widget</button>
      </div>
      <component :is="widget" v-if="widget" />
      <p v-else class="muted">Todavía no se pidió el widget.</p>
    </section>

    <section class="panel stack">
      <h2>Suspense (await en setup) + ErrorBoundary</h2>
      <div class="row">
        <label class="row">
          Usuario
          <select v-model.number="userId" class="input">
            <option v-for="id in userIds" :key="id" :value="id">#{{ id }}</option>
          </select>
        </label>
        <label class="row">
          <input v-model="forceError" type="checkbox" />
          Forzar error
        </label>
      </div>

      <ErrorBoundary>
        <Suspense :timeout="0">
          <UserCard :key="`${userId}-${forceError}`" :id="userId" :fail="forceError" />
          <template #fallback>
            <p class="muted" role="status">Cargando usuario…</p>
          </template>
        </Suspense>
      </ErrorBoundary>
      <p class="muted">
        Con «Forzar error» el fallo queda contenido en el boundary. Destildá la opción y usá
        «Reintentar».
      </p>
    </section>
  </div>
</template>
