<script setup lang="ts">
const { tone = 'neutral' } = defineProps<{
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
}>()
</script>

<template>
  <span class="badge" :class="`badge--${tone}`"><slot /></span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.1rem 0.5rem;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.5;
  white-space: nowrap;
  border-radius: 999px;
}

.badge--neutral {
  color: var(--color-text-muted);
  background: var(--color-surface-muted);
}

.badge--info {
  color: var(--color-info);
  background: var(--color-info-soft);
}

.badge--success {
  color: var(--color-success);
  background: var(--color-success-soft);
}

.badge--warning {
  color: var(--color-warning);
  background: var(--color-warning-soft);
}

.badge--danger {
  color: var(--color-danger);
  background: var(--color-danger-soft);
}
</style>
