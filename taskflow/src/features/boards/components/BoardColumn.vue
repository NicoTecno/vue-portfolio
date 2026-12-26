<script setup lang="ts">
import { computed, useId } from 'vue'
import type { User } from '@/features/auth'
import { useBoardDnd } from '../composables/useBoardDnd'
import type { MoveDirection } from '../domain/columns'
import type { Column, Task } from '../domain/types'
import QuickAddTask from './QuickAddTask.vue'
import TaskCard from './TaskCard.vue'

const {
  column,
  tasks,
  total,
  members,
  canWrite = false,
  canReorder = false,
  hasPrevious = false,
  hasNext = false,
} = defineProps<{
  column: Column
  /** Tarjetas visibles en este momento (ya filtradas). */
  tasks: readonly Task[]
  /** Cuántas tarjetas tiene la columna en total, sin filtros. */
  total: number
  members: ReadonlyMap<string, User>
  /** Puede agregar tarjetas. */
  canWrite?: boolean
  /** Puede mover tarjetas (botones y arrastre). */
  canReorder?: boolean
  hasPrevious?: boolean
  hasNext?: boolean
}>()

const emit = defineEmits<{
  move: [taskId: string, direction: MoveDirection]
}>()

const headingId = useId()
const dnd = useBoardDnd()

/** Qué movimientos tiene cada tarjeta (en el mismo orden que `tasks`). */
const movesByTask = computed(() =>
  tasks.map((_task, index) => ({
    left: hasPrevious,
    right: hasNext,
    up: index > 0,
    down: index < tasks.length - 1,
  })),
)

/**
 * Delante de qué tarjeta se dibuja el indicador de «se soltaría acá».
 * `undefined` = no hay indicador en esta columna; `null` = al final de la lista.
 * El índice de `dropTarget` se cuenta SIN la tarjeta arrastrada, igual que `moveTask`.
 */
const dropBeforeId = computed<string | null | undefined>(() => {
  const target = dnd.dropTarget.value
  if (!target || target.columnId !== column.id) return undefined

  const remaining = tasks.filter((task) => task.id !== dnd.draggingId.value)
  return remaining[target.index]?.id ?? null
})
</script>

<template>
  <section
    class="column"
    :aria-labelledby="headingId"
    @dragover="dnd.overColumn($event, column.id)"
    @dragleave="dnd.leaveColumn($event, column.id)"
    @drop="dnd.drop($event)"
  >
    <header class="column__header">
      <h2 :id="headingId" class="column__title">{{ column.title }}</h2>
      <span class="column__count" :aria-label="`${tasks.length} de ${total} tarjetas`">
        {{ tasks.length === total ? total : `${tasks.length}/${total}` }}
      </span>
    </header>

    <ul class="column__list">
      <template v-for="(task, index) in tasks" :key="task.id">
        <li v-if="dropBeforeId === task.id" class="column__drop" aria-hidden="true"></li>
        <TaskCard
          :task="task"
          :assignee="task.assigneeId ? members.get(task.assigneeId) : undefined"
          :can-move="canReorder"
          :moves="movesByTask[index] ?? { left: false, right: false, up: false, down: false }"
          :dragging="dnd.draggingId.value === task.id"
          @move="(direction) => emit('move', task.id, direction)"
          @dragstart="dnd.startDrag($event, task.id)"
          @dragend="dnd.endDrag()"
        />
      </template>
      <li v-if="dropBeforeId === null" class="column__drop" aria-hidden="true"></li>
    </ul>

    <p v-if="tasks.length === 0" class="column__empty">
      {{ total === 0 ? 'Sin tarjetas todavía.' : 'Ninguna tarjeta coincide con los filtros.' }}
    </p>

    <QuickAddTask v-if="canWrite" :column-id="column.id" />
  </section>
</template>

<style scoped>
.column {
  display: flex;
  flex: 0 0 18rem;
  flex-direction: column;
  gap: var(--space-3);
  min-height: 12rem;
  padding: var(--space-3);
  background: var(--color-surface-muted);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
}

.column__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-1) var(--space-1) 0;
}

.column__title {
  margin: 0;
  font-size: 0.95rem;
}

.column__count {
  min-width: 1.6rem;
  padding: 0 var(--space-2);
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--color-text-muted);
  text-align: center;
  background: var(--color-surface);
  border-radius: 999px;
}

.column__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: 0;
  margin: 0;
  list-style: none;
}

.column__drop {
  height: 3px;
  margin: -1px 0;
  list-style: none;
  background: var(--color-primary);
  border-radius: 999px;
}

.column__empty {
  margin: 0;
  font-size: 0.875rem;
  color: var(--color-text-muted);
  text-align: center;
}
</style>
