<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { movies, queryCatalog, type SortKey } from './catalogData'
import { useNumberQuery, useStringQuery } from './useRouteQuery'
import { useUnsavedChangesGuard } from './useUnsavedChangesGuard'

const PAGE_SIZE = 6
const route = useRoute()

/* ───── Estado en la URL: ?q=…&sort=…&page=… ───── */
const q = useStringQuery('q')
const sortParam = useStringQuery('sort', 'title')
const page = useNumberQuery('page', 1)

// La URL es entrada del usuario: se normaliza a un valor válido.
const sort = computed<SortKey>({
  get: () => (sortParam.value === 'year' ? 'year' : 'title'),
  set: (value) => {
    sortParam.value = value
  },
})

const result = computed(() =>
  queryCatalog(movies, { q: q.value, sort: sort.value, page: page.value, pageSize: PAGE_SIZE }),
)

// Al cambiar los filtros se vuelve a la página 1 (después de que la URL se actualizó).
watch([q, sort], () => {
  page.value = 1
})

/* ───── Guard de salida ───── */
const draft = ref('')
const saved = ref('')
const isDirty = computed(() => draft.value !== saved.value)

useUnsavedChangesGuard(() => isDirty.value)

function save() {
  saved.value = draft.value
}
</script>

<template>
  <div class="stack">
    <section class="panel stack">
      <h2>Filtros guardados en la URL</h2>
      <p class="mono muted" data-test="url">{{ route.fullPath }}</p>

      <div class="row">
        <input
          v-model="q"
          class="input"
          type="search"
          placeholder="Buscar película…"
          aria-label="Buscar película"
        />
        <label class="row">
          Orden
          <select v-model="sort" class="input">
            <option value="title">Título</option>
            <option value="year">Año</option>
          </select>
        </label>
        <RouterLink class="btn" :to="{ query: { q: 'el' } }">Atajo: «el»</RouterLink>
      </div>

      <ul class="stack">
        <li v-for="movie in result.items" :key="movie.id" class="row">
          <strong>{{ movie.title }}</strong>
          <span class="badge">{{ movie.year }}</span>
        </li>
      </ul>
      <p v-if="result.total === 0" class="muted">Sin resultados para «{{ q }}».</p>

      <div class="row">
        <button
          type="button"
          class="btn"
          :disabled="result.page <= 1"
          @click="page = result.page - 1"
        >
          ← Anterior
        </button>
        <span class="muted"
          >Página {{ result.page }} de {{ result.pages }} · {{ result.total }} resultados</span
        >
        <button
          type="button"
          class="btn"
          :disabled="result.page >= result.pages"
          @click="page = result.page + 1"
        >
          Siguiente →
        </button>
      </div>
      <p class="muted">
        Recargá la página o copiá la URL: el estado se conserva. Usá el botón «Atrás» del navegador.
      </p>
    </section>

    <section class="panel stack">
      <h2>onBeforeRouteLeave: cambios sin guardar</h2>
      <textarea
        v-model="draft"
        class="input"
        rows="3"
        placeholder="Escribí un borrador…"
        aria-label="Borrador"
      />
      <div class="row">
        <button type="button" class="btn btn-primary" :disabled="!isDirty" @click="save">
          Guardar
        </button>
        <span v-if="isDirty" class="badge badge--warn" role="status">Cambios sin guardar</span>
        <RouterLink class="btn" to="/">Ir al inicio (pide confirmación si hay cambios)</RouterLink>
      </div>
    </section>
  </div>
</template>
