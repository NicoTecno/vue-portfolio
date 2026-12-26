<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { RouterLink, RouterView } from 'vue-router'
import { isHttpError } from '@/core/http'
import { useAuthStore } from '@/features/auth'
import { useTeamStore } from '@/features/team'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseIcon from '@/shared/ui/BaseIcon'
import BaseSkeleton from '@/shared/ui/BaseSkeleton.vue'
import EmptyState from '@/shared/ui/EmptyState.vue'
import BoardColumn from '../components/BoardColumn.vue'
import BoardFilters from '../components/BoardFilters.vue'
import { useBoardActions } from '../composables/useBoardActions'
import { provideBoardDnd } from '../composables/useBoardDnd'
import { useBoardFilters } from '../composables/useBoardFilters'
import { locateTask, type MoveDirection } from '../domain/columns'
import { filterTasks } from '../domain/filters'
import { useBoardStore } from '../stores/useBoardStore'

// `props: true` en la ruta: el id llega como prop y el componente no depende del router para leerlo.
const { boardId } = defineProps<{
  boardId: string
}>()

const auth = useAuthStore()
const team = useTeamStore()
const store = useBoardStore()
const actions = useBoardActions()

const { board, status, failure, error, isSaving, columnsWithTasks } = storeToRefs(store)
const { members } = storeToRefs(team)
const {
  search,
  priority,
  assignee,
  filters,
  active: filtersActive,
  clear: clearFilters,
} = useBoardFilters()

const canWrite = computed(() => auth.hasPermission('task:write'))
// Con filtros activos los índices de la lista visible no son los del tablero: no se reordena.
const canReorder = computed(() => canWrite.value && !filtersActive.value)

const membersById = computed(
  () => new Map(members.value.map((member) => [member.id, member] as const)),
)

const visibleColumns = computed(() =>
  columnsWithTasks.value.map(({ column, tasks }) => ({
    column,
    tasks: filterTasks(tasks, filters.value),
    total: tasks.length,
  })),
)

const notFound = computed(() => isHttpError(failure.value) && failure.value.status === 404)

// Carga al entrar y cada vez que cambia el tablero (la misma vista se reutiliza entre /boards/a y /boards/b).
watch(
  () => boardId,
  (id) => {
    void store.load(id)
  },
  { immediate: true },
)

onMounted(() => {
  void team.ensureLoaded()
})

/* ───────────────────────── Mover tarjetas ───────────────────────── */

const columnsElement = useTemplateRef<HTMLElement>('columns-element')
const announcement = ref('')

/** Texto para lectores de pantalla: la tarjeta cambia de lugar y, sin esto, nadie se entera. */
function announceLocation(taskId: string) {
  const task = store.getTask(taskId)
  const location = locateTask(store.columns, taskId)
  const column = location ? store.columns[location.columnIndex] : undefined
  if (!task || !location || !column) return

  announcement.value = `«${task.title}» ahora está en «${column.title}», posición ${location.index + 1} de ${column.taskIds.length}.`
}

/**
 * Al mover una tarjeta con un botón, la tarjeta se vuelve a crear en su nueva columna y el foco se
 * perdería. Lo devolvemos al mismo botón (o, si ya no puede ir más lejos, al enlace de la tarjeta).
 */
function focusMoveControl(taskId: string, direction: MoveDirection) {
  const cards = columnsElement.value?.querySelectorAll<HTMLElement>('[data-task-id]') ?? []
  const card = Array.from(cards).find((element) => element.dataset.taskId === taskId)
  const control = card?.querySelector<HTMLButtonElement>(
    `[data-move="${direction}"]:not(:disabled)`,
  )
  const target = control ?? card?.querySelector<HTMLElement>('[data-task-link]')
  target?.focus()
}

function onMove(taskId: string, direction: MoveDirection) {
  const request = actions.moveTaskBy(taskId, direction)
  // El cambio optimista es síncrono: en el próximo tick el botón ya está en su nueva posición.
  void nextTick().then(() => focusMoveControl(taskId, direction))
  void request.then((ok) => {
    if (ok) announceLocation(taskId)
  })
}

// Arrastrar y soltar (mouse). Los botones de cada tarjeta son la alternativa accesible.
provideBoardDnd({
  enabled: canReorder,
  onMove: (taskId, target) => {
    void actions.moveTask(taskId, target).then((ok) => {
      if (ok) announceLocation(taskId)
    })
  },
})
</script>

<template>
  <section class="board" aria-labelledby="board-title">
    <header class="board__header">
      <div>
        <RouterLink :to="{ name: 'boards' }" class="board__back">
          <BaseIcon name="arrow-left" :size="16" />
          Todos los tableros
        </RouterLink>
        <h1 id="board-title" class="page__title">{{ board?.name ?? 'Tablero' }}</h1>
        <p v-if="board?.description" class="page__subtitle">{{ board.description }}</p>
      </div>

      <p class="board__status" role="status">
        <template v-if="isSaving">Guardando…</template>
        <template v-else-if="status === 'loading' && board">Actualizando…</template>
      </p>
    </header>

    <template v-if="board">
      <p v-if="status === 'error'" class="board__notice" role="alert">
        No pudimos actualizar el tablero: estás viendo lo último que se cargó.
        <BaseButton size="sm" variant="ghost" @click="store.load(boardId)">Reintentar</BaseButton>
      </p>

      <BoardFilters
        v-model:search="search"
        v-model:priority="priority"
        v-model:assignee="assignee"
        :members="members"
        :active="filtersActive"
        @clear="clearFilters"
      />

      <p v-if="!canWrite" class="board__hint">Tenés acceso de solo lectura en este tablero.</p>
      <p v-else-if="filtersActive" class="board__hint">
        Con filtros activos no se pueden mover tarjetas: quitalos para reordenar.
      </p>

      <div ref="columns-element" class="board__columns">
        <BoardColumn
          v-for="(entry, index) in visibleColumns"
          :key="entry.column.id"
          :column="entry.column"
          :tasks="entry.tasks"
          :total="entry.total"
          :members="membersById"
          :can-write="canWrite"
          :can-reorder="canReorder"
          :has-previous="index > 0"
          :has-next="index < visibleColumns.length - 1"
          @move="onMove"
        />
      </div>
    </template>

    <EmptyState
      v-else-if="status === 'error'"
      icon="alert"
      :title="notFound ? 'Este tablero no existe' : 'No pudimos cargar el tablero'"
      :description="notFound ? 'Puede haber sido eliminado.' : (error ?? undefined)"
    >
      <template #actions>
        <BaseButton v-if="!notFound" variant="primary" @click="store.load(boardId)">
          Reintentar
        </BaseButton>
        <RouterLink :to="{ name: 'boards' }" class="board__back">Volver a tableros</RouterLink>
      </template>
    </EmptyState>

    <div v-else class="board__columns" aria-busy="true" aria-label="Cargando el tablero">
      <BaseSkeleton v-for="n in 3" :key="n" width="18rem" height="14rem" />
    </div>

    <p class="visually-hidden" role="status">{{ announcement }}</p>

    <!-- Ruta hija: el detalle de una tarjeta se abre como modal (/boards/:boardId/tasks/:taskId). -->
    <RouterView />
  </section>
</template>

<style scoped>
.board {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

.board__header {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
  align-items: flex-start;
  justify-content: space-between;
}

.board__back {
  display: inline-flex;
  gap: var(--space-1);
  align-items: center;
  margin-bottom: var(--space-2);
  font-size: 0.875rem;
  color: var(--color-text-muted);
  text-decoration: none;
}

.board__back:hover {
  color: var(--color-text);
  text-decoration: underline;
}

.board__status {
  min-height: 1.5em;
  margin: 0;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.board__hint {
  margin: 0;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.board__notice {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  align-items: center;
  padding: var(--space-3) var(--space-4);
  margin: 0;
  color: var(--color-warning);
  background: var(--color-warning-soft);
  border-radius: var(--radius-md);
}

.board__columns {
  display: flex;
  gap: var(--space-4);
  align-items: flex-start;
  padding-bottom: var(--space-4);
  overflow-x: auto;
}
</style>
