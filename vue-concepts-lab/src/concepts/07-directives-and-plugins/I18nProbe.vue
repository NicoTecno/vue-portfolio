<script setup lang="ts">
import { useI18n } from './i18n'

// Las dos formas de consumir el plugin conviven: composable y propiedad global `$t`.
const { t, locale, availableLocales } = useI18n()
</script>

<template>
  <div class="stack">
    <p>
      <strong>{{ $t('greeting', { name: 'Nico' }) }}</strong>
    </p>
    <p>{{ t('items', { count: 3 }) }}</p>
    <p class="muted">{{ t('pluginNote') }}</p>
    <div class="row" role="group" aria-label="Idioma">
      <button
        v-for="code in availableLocales"
        :key="code"
        type="button"
        class="btn"
        :class="{ 'btn-primary': locale === code }"
        :aria-pressed="locale === code"
        @click="locale = code"
      >
        {{ code }}
      </button>
    </div>
  </div>
</template>
