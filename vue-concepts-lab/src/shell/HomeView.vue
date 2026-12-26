<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { registry } from '@/shell/registry'
import type { ConceptLevel } from '@/shell/types'

type LevelFilter = ConceptLevel | 'todos'

const levels: readonly LevelFilter[] = ['todos', 'basico', 'intermedio', 'avanzado']
const query = ref('')
const level = ref<LevelFilter>('todos')

const visible = computed(() => {
  const needle = query.value.trim().toLowerCase()
  return registry.filter(({ meta }) => {
    const matchesLevel = level.value === 'todos' || meta.level === level.value
    const haystack = [meta.title, meta.summary, ...meta.vueApis].join(' ').toLowerCase()
    return matchesLevel && (needle === '' || haystack.includes(needle))
  })
})
</script>

<template>
  <section class="stack">
    <div>
      <h1>Conceptos de Vue 3</h1>
      <p class="muted">
        Cada tarjeta es un miniproyecto aislado: demo en vivo, explicación, errores comunes y tests.
      </p>
    </div>

    <div class="row">
      <input
        v-model="query"
        class="input"
        type="search"
        placeholder="Buscar concepto o API…"
        aria-label="Buscar concepto"
      />
      <div class="row" role="group" aria-label="Filtrar por nivel">
        <button
          v-for="option in levels"
          :key="option"
          type="button"
          class="btn level"
          :class="{ 'btn-primary': level === option }"
          :aria-pressed="level === option"
          @click="level = option"
        >
          {{ option }}
        </button>
      </div>
    </div>

    <p v-if="visible.length === 0" class="muted">Ningún concepto coincide con el filtro.</p>

    <ul class="cards">
      <li v-for="{ meta } in visible" :key="meta.id">
        <RouterLink :to="{ name: 'concept', params: { id: meta.id } }" class="card panel">
          <span class="order">{{ String(meta.order).padStart(2, '0') }}</span>
          <h2>{{ meta.title }}</h2>
          <p class="muted">{{ meta.summary }}</p>
          <span class="row">
            <span class="badge level">{{ meta.level }}</span>
            <span v-for="api in meta.vueApis.slice(0, 3)" :key="api" class="badge mono">{{
              api
            }}</span>
          </span>
        </RouterLink>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  height: 100%;
  color: inherit;
  text-decoration: none;
  transition:
    transform 0.15s ease,
    border-color 0.15s ease;
}

.card:hover,
.card:focus-visible {
  transform: translateY(-2px);
  border-color: var(--primary);
}

.card h2 {
  margin: 0;
}

.card p {
  margin: 0;
  flex: 1;
}

.order {
  font-family: var(--mono);
  color: var(--muted);
}

.level {
  text-transform: capitalize;
}
</style>
