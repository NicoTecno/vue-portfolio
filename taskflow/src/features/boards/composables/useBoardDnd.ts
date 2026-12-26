import { provide, ref, toValue, type InjectionKey, type MaybeRefOrGetter, type Ref } from 'vue'
import { injectStrict } from '@/shared/composables/injectStrict'
import { computeDropIndex, type MoveTarget } from '../domain/columns'

export interface BoardDndOptions {
  /** `false` desactiva el arrastre (solo lectura, o filtros activos: los índices serían ambiguos). */
  enabled: MaybeRefOrGetter<boolean>
  /** Se llama al soltar una tarjeta sobre una posición válida. */
  onMove: (taskId: string, target: MoveTarget) => void
}

export interface BoardDnd {
  /** Tarjeta que se está arrastrando. */
  readonly draggingId: Readonly<Ref<string | null>>
  /** Dónde caería si se soltara ahora (columna + posición sin contar la tarjeta arrastrada). */
  readonly dropTarget: Readonly<Ref<MoveTarget | null>>
  startDrag(event: DragEvent, taskId: string): void
  endDrag(): void
  overColumn(event: DragEvent, columnId: string): void
  leaveColumn(event: DragEvent, columnId: string): void
  drop(event: DragEvent): void
}

/**
 * Arrastrar y soltar con la API nativa de HTML (`dragstart`, `dragover`, `drop`).
 * Es una alternativa de MOUSE: la alternativa accesible (teclado, táctil, lector de pantalla) son
 * los botones de mover de cada tarjeta, que usan la misma lógica pura (`domain/columns.ts`).
 *
 * Separada de Vue: solo usa `ref`, así se puede testear sin montar componentes.
 */
export function createBoardDnd(options: BoardDndOptions): BoardDnd {
  const draggingId = ref<string | null>(null)
  const dropTarget = ref<MoveTarget | null>(null)

  function startDrag(event: DragEvent, taskId: string) {
    if (!toValue(options.enabled)) {
      event.preventDefault()
      return
    }

    draggingId.value = taskId
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move'
      // Firefox no inicia el arrastre si no hay datos asociados.
      event.dataTransfer.setData('text/plain', taskId)
    }
  }

  function endDrag() {
    draggingId.value = null
    dropTarget.value = null
  }

  function overColumn(event: DragEvent, columnId: string) {
    const taskId = draggingId.value
    if (taskId === null) return // se arrastra otra cosa (un archivo, un texto…): no es asunto nuestro

    event.preventDefault() // sin esto el navegador no permite soltar acá
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'

    const zone = event.currentTarget
    if (!(zone instanceof HTMLElement)) return

    // Centro vertical de cada tarjeta de la columna, sin la que se arrastra, de arriba hacia abajo.
    const midpoints = Array.from(zone.querySelectorAll<HTMLElement>('[data-task-id]'))
      .filter((card) => card.dataset.taskId !== taskId)
      .map((card) => {
        const rect = card.getBoundingClientRect()
        return rect.top + rect.height / 2
      })

    const index = computeDropIndex(midpoints, event.clientY)
    const current = dropTarget.value
    if (!current || current.columnId !== columnId || current.index !== index) {
      dropTarget.value = { columnId, index }
    }
  }

  function leaveColumn(event: DragEvent, columnId: string) {
    const zone = event.currentTarget
    const next = event.relatedTarget
    // `dragleave` también se dispara al pasar sobre un hijo: solo importa si el puntero salió de la columna.
    if (zone instanceof Node && next instanceof Node && zone.contains(next)) return

    if (dropTarget.value?.columnId === columnId) dropTarget.value = null
  }

  function drop(event: DragEvent) {
    const taskId = draggingId.value
    if (taskId === null) return

    event.preventDefault()
    const target = dropTarget.value
    endDrag()
    if (target) options.onMove(taskId, target)
  }

  return { draggingId, dropTarget, startDrag, endDrag, overColumn, leaveColumn, drop }
}

const BoardDndKey: InjectionKey<BoardDnd> = Symbol('board-dnd')

/** Lo llama la vista del tablero: crea el controlador y lo deja disponible para columnas y tarjetas. */
export function provideBoardDnd(options: BoardDndOptions): BoardDnd {
  const dnd = createBoardDnd(options)
  provide(BoardDndKey, dnd)
  return dnd
}

export function useBoardDnd(): BoardDnd {
  return injectStrict(BoardDndKey, 'useBoardDnd')
}
