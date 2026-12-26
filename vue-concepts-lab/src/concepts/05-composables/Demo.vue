<script setup lang="ts">
import { ref } from 'vue'
import { searchCountries } from './fakeApi'
import { useAsyncData } from './useAsyncData'
import { useDebouncedValue } from './useDebouncedValue'
import { useEventListener } from './useEventListener'
import { useLocalStorage } from './useLocalStorage'
import { useToggle } from './useToggle'

// useLocalStorage: recargá la página (o abrí otra pestaña) y la nota sigue ahí.
const note = useLocalStorage('lab:composables:note', '')

// useDebouncedValue + useAsyncData: el input cambia rápido, la request sale una vez
// y las respuestas viejas se descartan.
const term = ref('')
const debouncedTerm = useDebouncedValue(term, 400)
const { data: countries, status, error } = useAsyncData(searchCountries, debouncedTerm)

// useEventListener: se desregistra solo al desmontar.
const width = ref(window.innerWidth)
useEventListener(window, 'resize', () => {
  width.value = window.innerWidth
})

const [compact, toggleCompact] = useToggle(false)
</script>

<template>
  <div class="stack">
    <section class="panel stack">
      <h2>useLocalStorage</h2>
      <textarea
        v-model="note"
        class="input"
        rows="3"
        placeholder="Esta nota se guarda sola…"
        aria-label="Nota persistida"
      />
      <p class="muted">Se sincroniza entre pestañas gracias al evento <code>storage</code>.</p>
    </section>

    <section class="panel stack">
      <h2>useDebouncedValue + useAsyncData</h2>
      <input
        v-model="term"
        class="input"
        type="search"
        placeholder="Buscá un país (ej. «ar»)"
        aria-label="Buscar país"
      />
      <p class="row">
        <span
          class="badge"
          :class="{
            'badge--warn': status === 'pending',
            'badge--ok': status === 'success',
            'badge--danger': status === 'error',
          }"
        >
          {{ status }}
        </span>
        <span class="muted mono">término enviado: «{{ debouncedTerm }}»</span>
      </p>
      <p v-if="error" role="alert" class="badge badge--danger">{{ error.message }}</p>
      <ul v-else-if="countries?.length" :class="{ compact }">
        <li v-for="name in countries" :key="name">{{ name }}</li>
      </ul>
      <p v-else class="muted">Sin resultados.</p>
      <button type="button" class="btn" @click="toggleCompact()">
        Modo compacto: {{ compact ? 'sí' : 'no' }} (useToggle)
      </button>
    </section>

    <section class="panel">
      <h2>useEventListener</h2>
      <p>
        Ancho de la ventana: <strong>{{ width }}px</strong>
        <span class="muted"> — redimensioná para verlo cambiar.</span>
      </p>
    </section>
  </div>
</template>

<style scoped>
.compact {
  columns: 2;
  margin: 0;
  padding-left: 1.2rem;
}
</style>
