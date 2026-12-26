<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import type { User } from '@/features/auth'
import BaseAvatar from '@/shared/ui/BaseAvatar.vue'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseIcon, { type IconName } from '@/shared/ui/BaseIcon'
import { formatShortDate, isOverdue } from '@/shared/utils/date'
import type { MoveDirection } from '../domain/columns'
import { PRIORITY_LABELS, type Task, type TaskPriority } from '../domain/types'

const {
  task,
  assignee,
  canMove = false,
  moves,
  dragging = false,
} = defineProps<{
  task: Task
  assignee?: User
  /** Puede reordenarse: tiene permiso de escritura y no hay filtros activos. */
  canMove?: boolean
  /** Qué movimientos existen desde acá (en el borde del tablero no se puede ir más lejos). */
  moves: Readonly<Record<MoveDirection, boolean>>
  dragging?: boolean
}>()

const emit = defineEmits<{
  move: [direction: MoveDirection]
  dragstart: [event: DragEvent]
  dragend: []
}>()

const route = useRoute()

const PRIORITY_TONE = {
  low: 'neutral',
  medium: 'info',
  high: 'warning',
} as const satisfies Record<TaskPriority, 'neutral' | 'info' | 'warning'>

const MOVE_CONTROLS: readonly { direction: MoveDirection; icon: IconName; label: string }[] = [
  { direction: 'left', icon: 'arrow-left', label: 'Mover a la columna anterior' },
  { direction: 'up', icon: 'arrow-up', label: 'Subir' },
  { direction: 'down', icon: 'arrow-down', label: 'Bajar' },
  { direction: 'right', icon: 'arrow-right', label: 'Mover a la columna siguiente' },
]

const overdue = computed(() => task.dueDate !== null && isOverdue(task.dueDate))
</script>

<template>
  <li
    class="task"
    :class="{ 'task--dragging': dragging }"
    :data-task-id="task.id"
    :draggable="canMove"
    @dragstart="emit('dragstart', $event)"
    @dragend="emit('dragend')"
  >
    <div class="task__top">
      <BaseBadge :tone="PRIORITY_TONE[task.priority]">{{
        PRIORITY_LABELS[task.priority]
      }}</BaseBadge>
      <span v-if="task.dueDate" class="task__due" :class="{ 'task__due--overdue': overdue }">
        <BaseIcon name="calendar" :size="14" />
        {{ formatShortDate(task.dueDate) }}
        <span v-if="overdue" class="visually-hidden">(vencida)</span>
      </span>
    </div>

    <h3 class="task__title">
      <RouterLink
        class="task__link"
        data-task-link
        :to="{
          name: 'board-task',
          params: { boardId: task.boardId, taskId: task.id },
          query: route.query,
        }"
      >
        {{ task.title }}
      </RouterLink>
    </h3>

    <div class="task__bottom">
      <span v-if="assignee" class="task__assignee">
        <BaseAvatar :name="assignee.name" :size="22" />
        <span class="visually-hidden">Asignada a {{ assignee.name }}</span>
      </span>

      <div v-if="canMove" class="task__moves" role="group" :aria-label="`Mover «${task.title}»`">
        <button
          v-for="control in MOVE_CONTROLS"
          :key="control.direction"
          type="button"
          class="task__move"
          :data-move="control.direction"
          :disabled="!moves[control.direction]"
          :aria-label="`${control.label}: ${task.title}`"
          @click="emit('move', control.direction)"
        >
          <BaseIcon :name="control.icon" :size="14" />
        </button>
      </div>
    </div>
  </li>
</template>

<style scoped>
.task {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  list-style: none;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
}

.task[draggable='true'] {
  cursor: grab;
}

.task--dragging {
  opacity: 0.45;
}

.task__top,
.task__bottom {
  display: flex;
  gap: var(--space-2);
  align-items: center;
  justify-content: space-between;
}

.task__due {
  display: inline-flex;
  gap: var(--space-1);
  align-items: center;
  font-size: 0.8rem;
  color: var(--color-text-muted);
}

.task__due--overdue {
  font-weight: 600;
  color: var(--color-danger);
}

.task__title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
  line-height: 1.3;
}

.task__link {
  color: inherit;
  text-decoration: none;
}

.task__link:hover {
  text-decoration: underline;
}

.task__link:focus-visible {
  border-radius: var(--radius-sm);
  outline: none;
  box-shadow: var(--focus-ring);
}

.task__assignee {
  display: inline-flex;
}

.task__moves {
  display: flex;
  gap: 2px;
  margin-left: auto;
}

.task__move {
  display: inline-grid;
  place-items: center;
  width: 1.7rem;
  height: 1.7rem;
  padding: 0;
  color: var(--color-text-muted);
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: var(--radius-sm);
}

.task__move:hover:not(:disabled) {
  color: var(--color-text);
  background: var(--color-surface-muted);
}

.task__move:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.task__move:disabled {
  cursor: not-allowed;
  opacity: 0.3;
}
</style>
