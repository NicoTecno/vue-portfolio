<script setup lang="ts">
import { computed, ref } from 'vue'
import { DynamicHeading } from './DynamicHeading'
import { SeparatedList } from './SeparatedList'
import { findView, views } from './views'

// El input numérico puede traer cualquier número (o vacío): se normaliza a un nivel válido.
const levelInput = ref(2)
const level = computed(
  () => Math.min(6, Math.max(1, Math.trunc(levelInput.value) || 1)) as 1 | 2 | 3 | 4 | 5 | 6,
)
const tags = ref(['Vue', 'Pinia', 'Vite', 'Vitest'])
const showLast = ref(true)

const currentKey = ref('summary')
const CurrentView = computed(() => findView(currentKey.value))
</script>

<template>
  <div class="stack">
    <section class="panel stack">
      <h2>Componente funcional: DynamicHeading</h2>
      <label class="row">
        Nivel
        <input v-model.number="levelInput" class="input" type="number" min="1" max="6" />
      </label>
      <DynamicHeading :level="level">Soy un &lt;h{{ level }}&gt; generado con h()</DynamicHeading>
    </section>

    <section class="panel stack">
      <h2>SeparatedList: recorrer los hijos de un slot</h2>
      <SeparatedList separator="/">
        <span v-for="tag in tags" :key="tag" class="badge">{{ tag }}</span>
        <span v-if="showLast" class="badge badge--ok">v-if verdadero</span>
      </SeparatedList>
      <div class="row">
        <button type="button" class="btn" @click="tags.push(`Tag ${tags.length + 1}`)">
          Agregar
        </button>
        <button type="button" class="btn" @click="tags.pop()">Quitar</button>
        <label class="row"><input v-model="showLast" type="checkbox" /> Mostrar el último</label>
      </div>
      <p class="muted">
        Los separadores se recalculan solos aunque los hijos vengan de un <code>v-for</code> o de un
        <code>v-if</code>.
      </p>
    </section>

    <section class="panel stack">
      <h2>&lt;component :is&gt; con registro de vistas</h2>
      <div class="row" role="group" aria-label="Elegir vista">
        <button
          v-for="view in views"
          :key="view.key"
          type="button"
          class="btn"
          :class="{ 'btn-primary': currentKey === view.key }"
          :aria-pressed="currentKey === view.key"
          @click="currentKey = view.key"
        >
          {{ view.label }}
        </button>
      </div>
      <component :is="CurrentView" v-if="CurrentView" />
    </section>
  </div>
</template>
