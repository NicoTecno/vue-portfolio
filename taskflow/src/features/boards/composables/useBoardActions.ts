import { getErrorMessage } from '@/core/http'
import { useToast } from '@/shared/toast'
import { resolveMove, type MoveDirection, type MoveTarget } from '../domain/columns'
import type { TaskPatch } from '../domain/types'
import { useBoardStore } from '../stores/useBoardStore'

/**
 * Acciones del tablero pensadas para la UI: llaman al store y convierten los errores en avisos.
 * El store solo revierte y relanza; decidir qué se le dice a la persona es trabajo de la interfaz.
 *
 * Todas devuelven `true` si salió bien, así quien las usa puede (por ejemplo) cerrar un formulario.
 */
export function useBoardActions() {
  const store = useBoardStore()
  const toast = useToast()

  async function attempt(
    operation: () => Promise<unknown>,
    failureMessage: string,
  ): Promise<boolean> {
    try {
      await operation()
      return true
    } catch (error) {
      toast.error(`${failureMessage} ${getErrorMessage(error, '')}`.trim())
      return false
    }
  }

  function createTask(columnId: string, title: string): Promise<boolean> {
    return attempt(() => store.createTask({ columnId, title }), 'No pudimos crear la tarjeta.')
  }

  function updateTask(taskId: string, patch: TaskPatch): Promise<boolean> {
    return attempt(() => store.updateTask(taskId, patch), 'No pudimos guardar los cambios.')
  }

  function moveTask(taskId: string, target: MoveTarget): Promise<boolean> {
    return attempt(
      () => store.move(taskId, target),
      'No pudimos mover la tarjeta: volvió a su lugar.',
    )
  }

  /** Mueve «una posición hacia…»: lo que usan los botones (alternativa accesible al arrastre). */
  function moveTaskBy(taskId: string, direction: MoveDirection): Promise<boolean> {
    const target = resolveMove(store.columns, taskId, direction)
    return target ? moveTask(taskId, target) : Promise.resolve(false)
  }

  function deleteTask(taskId: string): Promise<boolean> {
    return attempt(
      () => store.deleteTask(taskId),
      'No pudimos eliminar la tarjeta: volvió a su lugar.',
    )
  }

  return { createTask, updateTask, moveTask, moveTaskBy, deleteTask }
}
