<script setup lang="ts">
import { inject, ref } from 'vue'
import { scopeKey } from './scope'

// Sin ningún provider por encima, se usa el valor por defecto.
const scope = inject(scopeKey, ref('global'))
</script>

<template>
  <span class="badge">inyectado: {{ scope }}</span>
</template>
