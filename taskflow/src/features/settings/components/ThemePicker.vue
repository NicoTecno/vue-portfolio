<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { THEME_LABELS, THEME_PREFERENCES } from '../domain/theme'
import { useSettingsStore } from '../stores/useSettingsStore'

// `storeToRefs` mantiene la reactividad al extraer el estado: `v-model` escribe directo en el store.
const { theme } = storeToRefs(useSettingsStore())
</script>

<template>
  <fieldset class="picker">
    <legend class="picker__legend">Tema de color</legend>
    <label v-for="option in THEME_PREFERENCES" :key="option" class="picker__option">
      <input v-model="theme" type="radio" name="theme" :value="option" />
      <span>{{ THEME_LABELS[option] }}</span>
    </label>
  </fieldset>
</template>

<style scoped>
.picker {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: 0;
  margin: 0;
  border: 0;
}

.picker__legend {
  padding: 0;
  margin-bottom: var(--space-3);
  font-weight: 600;
}

.picker__option {
  display: flex;
  gap: var(--space-3);
  align-items: center;
  cursor: pointer;
}

.picker__option input {
  accent-color: var(--color-primary);
}

.picker__option input:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}
</style>
