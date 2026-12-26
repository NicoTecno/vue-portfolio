<script setup lang="ts" generic="T extends { id: string | number }">
import { computed } from 'vue'

const { items, selectedId = null } = defineProps<{
  items: readonly T[]
  selectedId?: T['id'] | null
}>()

const emit = defineEmits<{ select: [item: T] }>()

// El contrato de slots: `item` es obligatorio; `header` y `empty` son opcionales.
defineSlots<{
  header?(props: { count: number }): unknown
  item(props: { item: T; index: number; selected: boolean }): unknown
  empty?(): unknown
}>()

const rows = computed(() =>
  items.map((item, index) => ({ item, index, selected: item.id === selectedId })),
)
</script>

<template>
  <section class="panel stack">
    <header v-if="$slots.header" class="row">
      <slot name="header" :count="items.length" />
    </header>

    <ul v-if="items.length > 0" class="list">
      <li v-for="row in rows" :key="row.item.id">
        <button
          type="button"
          class="list__item"
          :class="{ 'is-selected': row.selected }"
          :aria-pressed="row.selected"
          @click="emit('select', row.item)"
        >
          <slot name="item" :item="row.item" :index="row.index" :selected="row.selected">
            {{ row.item.id }}
          </slot>
        </button>
      </li>
    </ul>

    <slot v-else name="empty">
      <p class="muted">Sin elementos.</p>
    </slot>
  </section>
</template>

<style scoped>
.list {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.list__item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.5rem 0.75rem;
  font: inherit;
  text-align: left;
  color: var(--text);
  cursor: pointer;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 8px;
}

.list__item:hover,
.list__item.is-selected {
  border-color: var(--primary);
}

.list__item:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}
</style>
