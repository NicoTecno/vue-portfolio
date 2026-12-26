import type { Column } from './types'

/*
 * Lógica pura del tablero: funciones sin Vue, sin red y sin mutaciones.
 * Reciben columnas y devuelven columnas NUEVAS (solo se clonan las que cambian; el resto
 * conserva su referencia) o la MISMA referencia cuando no hay nada que hacer.
 * Esa propiedad permite detectar «no cambió nada» con `===` y evita requests inútiles.
 * La usan el store (UI optimista), el servidor simulado y los tests.
 */

export type MoveDirection = 'left' | 'right' | 'up' | 'down'

export interface MoveTarget {
  columnId: string
  /** Posición dentro de la columna destino, contada SIN la tarjeta que se mueve. */
  index: number
}

export interface TaskLocation extends MoveTarget {
  columnIndex: number
}

function insertAt<T>(items: readonly T[], index: number, item: T): T[] {
  return [...items.slice(0, index), item, ...items.slice(index)]
}

/** Índice válido en `[0, max]`. `NaN` se interpreta como «al final». */
function normalizeIndex(index: number, max: number): number {
  if (Number.isNaN(index)) return max
  return Math.min(Math.max(Math.trunc(index), 0), max)
}

export function locateTask(columns: readonly Column[], taskId: string): TaskLocation | null {
  for (const [columnIndex, column] of columns.entries()) {
    const index = column.taskIds.indexOf(taskId)
    if (index !== -1) return { columnId: column.id, columnIndex, index }
  }
  return null
}

/** Quita una tarjeta de las columnas (no hace nada si no está). */
export function removeTask(columns: readonly Column[], taskId: string): readonly Column[] {
  if (!locateTask(columns, taskId)) return columns

  return columns.map((column) =>
    column.taskIds.includes(taskId)
      ? { ...column, taskIds: column.taskIds.filter((id) => id !== taskId) }
      : column,
  )
}

/** Inserta una tarjeta en una columna. Idempotente: si ya existía en otra parte, la mueve. */
export function insertTask(
  columns: readonly Column[],
  columnId: string,
  taskId: string,
  index = Number.POSITIVE_INFINITY,
): readonly Column[] {
  if (!columns.some((column) => column.id === columnId)) return columns

  return removeTask(columns, taskId).map((column) =>
    column.id === columnId
      ? {
          ...column,
          taskIds: insertAt(column.taskIds, normalizeIndex(index, column.taskIds.length), taskId),
        }
      : column,
  )
}

/** Mueve una tarjeta dentro de su columna o a otra. */
export function moveTask(
  columns: readonly Column[],
  taskId: string,
  toColumnId: string,
  toIndex: number,
): readonly Column[] {
  const from = locateTask(columns, taskId)
  const target = columns.find((column) => column.id === toColumnId)
  const source = from ? columns[from.columnIndex] : undefined
  if (!from || !source || !target) return columns

  const withoutTask = source.taskIds.filter((id) => id !== taskId)

  if (source.id === target.id) {
    const reordered = insertAt(withoutTask, normalizeIndex(toIndex, withoutTask.length), taskId)
    const isSameOrder = reordered.every((id, position) => id === source.taskIds[position])
    if (isSameOrder) return columns

    return columns.map((column) =>
      column.id === source.id ? { ...column, taskIds: reordered } : column,
    )
  }

  const targetIds = insertAt(target.taskIds, normalizeIndex(toIndex, target.taskIds.length), taskId)

  return columns.map((column) => {
    if (column.id === source.id) return { ...column, taskIds: withoutTask }
    if (column.id === target.id) return { ...column, taskIds: targetIds }
    return column
  })
}

/**
 * Traduce «mover una posición hacia…» a un destino concreto.
 * Es lo que usan los botones (alternativa accesible al drag & drop con mouse).
 * Devuelve `null` cuando no hay a dónde ir (borde del tablero o de la columna).
 */
export function resolveMove(
  columns: readonly Column[],
  taskId: string,
  direction: MoveDirection,
): MoveTarget | null {
  const location = locateTask(columns, taskId)
  const column = location ? columns[location.columnIndex] : undefined
  if (!location || !column) return null

  switch (direction) {
    case 'up':
      return location.index > 0 ? { columnId: column.id, index: location.index - 1 } : null
    case 'down':
      return location.index < column.taskIds.length - 1
        ? { columnId: column.id, index: location.index + 1 }
        : null
    case 'left':
    case 'right': {
      const neighbour = columns[location.columnIndex + (direction === 'left' ? -1 : 1)]
      return neighbour
        ? { columnId: neighbour.id, index: Math.min(location.index, neighbour.taskIds.length) }
        : null
    }
  }
}

/**
 * Posición de inserción al arrastrar: cuántas tarjetas quedan «por encima» del puntero.
 * `midpoints` son las coordenadas Y del centro de cada tarjeta (sin la arrastrada),
 * ordenadas de arriba hacia abajo. Separarla del DOM la hace testeable sin navegador.
 */
export function computeDropIndex(midpoints: readonly number[], pointerY: number): number {
  let index = 0
  for (const midpoint of midpoints) {
    if (pointerY > midpoint) index += 1
    else break
  }
  return index
}
