import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { useLoadable } from '@/shared/composables/useLoadable'
import { boardsApi, type NewTaskRequest } from '../api/boardsApi'
import { insertTask, locateTask, moveTask, removeTask, type MoveTarget } from '../domain/columns'
import { applyPatch, confirmPatch, revertPatch } from '../domain/taskPatch'
import type { Board, Column, Task, TaskPatch } from '../domain/types'

type TasksById = Readonly<Record<string, Task>>

function tasksOf(column: Column, tasksById: TasksById): Task[] {
  const tasks: Task[] = []
  for (const id of column.taskIds) {
    const task = tasksById[id]
    if (task) tasks.push(task)
  }
  return tasks
}

/**
 * El tablero abierto: columnas (orden) + tarjetas (datos) + todas las escrituras.
 *
 * Diseño:
 * - El estado es INMUTABLE y vive en `shallowRef`: cada cambio reemplaza la referencia (las funciones
 *   de `domain/columns` ya devuelven copias). Vue no recorre ni proxifica cientos de tarjetas.
 * - Las escrituras son OPTIMISTAS: se aplican en el momento, se envían, y si fallan se deshacen con la
 *   operación INVERSA aplicada al estado ACTUAL (no a una foto vieja), así un rollback no borra
 *   cambios que ocurrieron en el medio. Cada rollback verifica que el estado siga siendo el optimista.
 * - Límite conocido (docs/decisions.md): dos escrituras en vuelo sobre el MISMO campo se resuelven con
 *   «gana la última»; volver a cargar el tablero siempre reconcilia con el servidor.
 * - El store no muestra avisos: revierte y relanza el error; la UI decide qué decirle a la persona.
 */
export const useBoardStore = defineStore('board', () => {
  const board = shallowRef<Board | null>(null)
  const columns = shallowRef<readonly Column[]>([])
  const tasksById = shallowRef<TasksById>({})
  const loader = useLoadable()
  const pendingWrites = ref(0)

  const isSaving = computed(() => pendingWrites.value > 0)

  /** Cada columna con sus tarjetas ya resueltas, en orden. */
  const columnsWithTasks = computed(() =>
    columns.value.map((column) => ({ column, tasks: tasksOf(column, tasksById.value) })),
  )

  function getTask(taskId: string): Task | undefined {
    return tasksById.value[taskId]
  }

  function setTask(task: Task): void {
    tasksById.value = { ...tasksById.value, [task.id]: task }
  }

  function dropTask(taskId: string): void {
    const next = { ...tasksById.value }
    delete next[taskId]
    tasksById.value = next
  }

  async function tracked<T>(operation: () => Promise<T>): Promise<T> {
    pendingWrites.value += 1
    try {
      return await operation()
    } finally {
      pendingWrites.value -= 1
    }
  }

  /* ───────────────────────── Lectura ───────────────────────── */

  function clear(): void {
    loader.reset()
    board.value = null
    columns.value = []
    tasksById.value = {}
  }

  async function load(boardId: string): Promise<void> {
    // Al cambiar de tablero no se muestra el anterior mientras carga el nuevo.
    // Si es el mismo tablero se conservan los datos mientras se revalida.
    if (board.value && board.value.id !== boardId) clear()

    const detail = await loader.run((signal) => boardsApi.get(boardId, signal))
    if (!detail) return

    board.value = detail.board
    columns.value = detail.columns
    tasksById.value = Object.fromEntries(detail.tasks.map((task) => [task.id, task] as const))
  }

  /* ───────────────────────── Escritura ───────────────────────── */

  /** Mover: optimista. La operación inversa es mover la tarjeta de vuelta a donde estaba. */
  async function move(taskId: string, target: MoveTarget): Promise<void> {
    const task = tasksById.value[taskId]
    const from = locateTask(columns.value, taskId)
    if (!task || !from) return

    const nextColumns = moveTask(columns.value, taskId, target.columnId, target.index)
    if (nextColumns === columns.value) return // ya estaba ahí: no hay nada que enviar

    const optimistic = locateTask(nextColumns, taskId)
    columns.value = nextColumns
    if (task.columnId !== target.columnId) setTask({ ...task, columnId: target.columnId })

    try {
      const saved = await tracked(() => boardsApi.moveTask(taskId, target))
      // Solo se adoptan los campos que esta operación posee: no se pisa una edición posterior.
      const current = tasksById.value[taskId]
      if (current) setTask({ ...current, columnId: saved.columnId, updatedAt: saved.updatedAt })
    } catch (error) {
      const now = locateTask(columns.value, taskId)
      const stillThere =
        optimistic !== null &&
        now !== null &&
        now.columnId === optimistic.columnId &&
        now.index === optimistic.index

      if (stillThere) {
        columns.value = moveTask(columns.value, taskId, from.columnId, from.index)
        const current = tasksById.value[taskId]
        if (current && current.columnId !== from.columnId) {
          setTask({ ...current, columnId: from.columnId })
        }
      }
      throw error
    }
  }

  /** Crear: PESIMISTA (el servidor asigna el id). Devuelve la tarjeta creada. */
  async function createTask(request: NewTaskRequest): Promise<Task> {
    const boardId = board.value?.id
    if (!boardId) throw new Error('No hay un tablero abierto.')

    const task = await tracked(() => boardsApi.createTask(boardId, request))

    // La persona pudo haber cambiado de tablero mientras esperaba la respuesta.
    if (board.value?.id === boardId) {
      setTask(task)
      columns.value = insertTask(columns.value, task.columnId, task.id)
    }
    return task
  }

  /** Editar: optimista a nivel de CAMPO. La inversa restaura solo los campos del parche. */
  async function updateTask(taskId: string, patch: TaskPatch): Promise<Task | undefined> {
    const original = tasksById.value[taskId]
    if (!original) return undefined
    if (Object.keys(patch).length === 0) return original

    setTask(applyPatch(original, patch))

    try {
      const saved = await tracked(() => boardsApi.updateTask(taskId, patch))
      const current = tasksById.value[taskId]
      if (current) setTask(confirmPatch(current, saved, patch))
      return saved
    } catch (error) {
      const current = tasksById.value[taskId]
      if (current) setTask(revertPatch(current, original, patch))
      throw error
    }
  }

  /** Eliminar: optimista. La inversa es volver a insertar la tarjeta en su posición. */
  async function deleteTask(taskId: string): Promise<void> {
    const task = tasksById.value[taskId]
    if (!task) return

    const from = locateTask(columns.value, taskId)
    columns.value = removeTask(columns.value, taskId)
    dropTask(taskId)

    try {
      await tracked(() => boardsApi.removeTask(taskId))
    } catch (error) {
      if (!tasksById.value[taskId]) {
        setTask(task)
        columns.value = insertTask(
          columns.value,
          from?.columnId ?? task.columnId,
          taskId,
          from?.index,
        )
      }
      throw error
    }
  }

  return {
    board,
    columns,
    tasksById,
    columnsWithTasks,
    status: loader.status,
    failure: loader.failure,
    error: loader.error,
    isLoading: loader.isLoading,
    isSaving,
    getTask,
    load,
    clear,
    move,
    createTask,
    updateTask,
    deleteTask,
  }
})
