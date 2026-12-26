<script setup lang="ts">
import { computed } from 'vue'
import { getInitials, hueFromString } from '../utils/avatar'

const { name, size = 28 } = defineProps<{
  name: string
  size?: number
}>()

const initials = computed(() => getInitials(name))
const style = computed(() => ({
  '--avatar-hue': String(hueFromString(name)),
  '--avatar-size': `${size}px`,
}))
</script>

<template>
  <span class="avatar" :style="style" role="img" :aria-label="name">{{ initials }}</span>
</template>

<style scoped>
.avatar {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: var(--avatar-size);
  height: var(--avatar-size);
  font-size: calc(var(--avatar-size) * 0.4);
  font-weight: 700;
  line-height: 1;
  color: #fff;
  /* Luminosidad baja y constante: el texto blanco mantiene contraste suficiente en cualquier matiz. */
  background: hsl(var(--avatar-hue) 55% 34%);
  border-radius: 50%;
  user-select: none;
}
</style>
