<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <section class="stack">
    <h1>Página no encontrada</h1>
    <p class="muted">La ruta que buscás no existe en el laboratorio.</p>
    <RouterLink to="/">Volver al listado</RouterLink>
  </section>
</template>
