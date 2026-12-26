<script setup lang="ts" generic="T extends { id: string }">
import type { DataTableColumn } from './dataTableTypes'

/**
 * Tabla genérica: `T` es el tipo de fila y se infiere de `rows`.
 * - `columns[].key` solo acepta propiedades de `T`.
 * - El slot `cell` recibe `row: T` correctamente tipado para personalizar celdas.
 */
defineProps<{
  rows: readonly T[]
  columns: readonly DataTableColumn<T>[]
  /** Nombre accesible de la tabla (se anuncia al navegar con lector de pantalla). */
  caption: string
}>()

defineSlots<{
  cell?(props: { row: T; column: DataTableColumn<T> }): unknown
  empty?(): unknown
}>()
</script>

<template>
  <div class="table-wrap">
    <table class="table">
      <caption class="visually-hidden">
        {{
          caption
        }}
      </caption>
      <thead>
        <tr>
          <th v-for="column in columns" :key="column.key" scope="col">{{ column.label }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.id">
          <td v-for="column in columns" :key="column.key">
            <slot name="cell" :row="row" :column="column">{{ row[column.key] }}</slot>
          </td>
        </tr>
        <tr v-if="rows.length === 0">
          <td :colspan="columns.length" class="table__empty">
            <slot name="empty">Sin datos para mostrar.</slot>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.table-wrap {
  overflow-x: auto;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: var(--space-3) var(--space-4);
  text-align: left;
  vertical-align: middle;
}

th {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  background: var(--color-surface-muted);
}

tbody tr + tr td {
  border-top: 1px solid var(--color-border);
}

.table__empty {
  color: var(--color-text-muted);
  text-align: center;
}
</style>
