<script setup lang="ts">
import { computed, defineAsyncComponent, onErrorCaptured, ref, watch, watchEffect } from 'vue'
import { RouterLink } from 'vue-router'
import { findConcept } from '@/shell/registry'

const props = defineProps<{ id: string }>()

const entry = computed(() => findConcept(props.id))

// La demo se descarga recién cuando se visita el concepto (code splitting por concepto).
const Demo = computed(() => (entry.value ? defineAsyncComponent(entry.value.loadDemo) : null))

// Si una demo explota, el resto del shell sigue vivo.
const demoError = ref<Error | null>(null)
onErrorCaptured((error) => {
  demoError.value = error instanceof Error ? error : new Error(String(error))
  return false
})
watch(
  () => props.id,
  () => {
    demoError.value = null
  },
)

watchEffect(() => {
  document.title = entry.value ? `${entry.value.meta.title} · Vue Concepts Lab` : 'Vue Concepts Lab'
})
</script>

<template>
  <article v-if="entry" class="stack">
    <RouterLink to="/" class="muted">← Todos los conceptos</RouterLink>

    <header>
      <p class="muted mono">
        Concepto {{ String(entry.meta.order).padStart(2, '0') }} · {{ entry.meta.level }}
      </p>
      <h1>{{ entry.meta.title }}</h1>
      <p>{{ entry.meta.summary }}</p>
      <p class="row">
        <span v-for="api in entry.meta.vueApis" :key="api" class="badge mono">{{ api }}</span>
      </p>
    </header>

    <section class="panel stack" aria-labelledby="demo-title">
      <h2 id="demo-title">Demo en vivo</h2>
      <div v-if="demoError" class="stack" role="alert">
        <span class="badge badge--danger">La demo falló: {{ demoError.message }}</span>
        <button type="button" class="btn" @click="demoError = null">Reintentar</button>
      </div>
      <Suspense v-else>
        <component :is="Demo" :key="entry.meta.id" />
        <template #fallback>
          <p class="muted">Cargando demo…</p>
        </template>
      </Suspense>
    </section>

    <div class="grid-2">
      <section class="panel">
        <h2>Qué te llevás</h2>
        <ul>
          <li v-for="item in entry.meta.takeaways" :key="item">{{ item }}</li>
        </ul>
      </section>
      <section class="panel">
        <h2>Errores comunes</h2>
        <ul>
          <li v-for="item in entry.meta.pitfalls" :key="item">{{ item }}</li>
        </ul>
      </section>
    </div>

    <p class="muted">
      Código: <code>src/concepts/{{ entry.folder }}/</code> ·
      <a :href="entry.meta.docs" target="_blank" rel="noopener noreferrer">Documentación oficial</a>
    </p>
  </article>

  <section v-else class="stack">
    <h1>Concepto no encontrado</h1>
    <p class="muted">
      No existe un concepto con id <code>{{ id }}</code>.
    </p>
    <RouterLink to="/">Volver al listado</RouterLink>
  </section>
</template>
