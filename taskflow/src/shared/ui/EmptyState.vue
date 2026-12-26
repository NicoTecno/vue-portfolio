<script setup lang="ts">
import BaseIcon, { type IconName } from './BaseIcon'

const {
  title,
  description,
  icon = 'board',
} = defineProps<{
  title: string
  description?: string
  icon?: IconName
}>()

defineSlots<{
  actions?(): unknown
}>()
</script>

<template>
  <div class="empty">
    <span class="empty__icon"><BaseIcon :name="icon" :size="28" /></span>
    <h2 class="empty__title">{{ title }}</h2>
    <p v-if="description" class="empty__description">{{ description }}</p>
    <div v-if="$slots.actions" class="empty__actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-6) var(--space-4);
  text-align: center;
}

.empty__icon {
  display: grid;
  place-items: center;
  width: 3.5rem;
  height: 3.5rem;
  color: var(--color-primary);
  background: var(--color-primary-soft);
  border-radius: 50%;
}

.empty__title {
  margin: var(--space-2) 0 0;
  font-size: 1.1rem;
}

.empty__description {
  max-width: 28rem;
  margin: 0;
  color: var(--color-text-muted);
}

.empty__actions {
  display: flex;
  gap: var(--space-2);
  margin-top: var(--space-3);
}
</style>
