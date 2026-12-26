<script setup lang="ts">
import { RouterView } from 'vue-router'
import { useThemeSync } from '@/features/settings'
import ToastHost from '@/shared/ui/ToastHost.vue'

// Aplica el tema elegido (claro / oscuro / automático) al <html>. Se hace una sola vez, acá arriba.
useThemeSync()
</script>

<template>
  <RouterView />
  <ToastHost />
</template>
