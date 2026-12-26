<script setup lang="ts">
import { fetchUser } from './fakeApi'

const props = defineProps<{ id: number; fail?: boolean }>()

// Top-level await: este componente es "asíncrono" y necesita un <Suspense> ancestro.
// Para volver a pedir datos con otro id se re-crea el componente con `:key`.
const user = await fetchUser(props.id, { fail: props.fail })
</script>

<template>
  <article class="panel stack">
    <h3>{{ user.name }}</h3>
    <p class="muted">{{ user.role }} · id {{ user.id }}</p>
  </article>
</template>
