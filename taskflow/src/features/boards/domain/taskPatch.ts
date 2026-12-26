import type { Task, TaskPatch } from './types'

/*
 * Parches de una tarjeta: aplicar, confirmar y revertir.
 * Es la parte PURA de las actualizaciones optimistas (la parte con red vive en el store).
 *
 * Regla común a `confirmPatch` y `revertPatch`: un campo solo se toca mientras todavía conserva el
 * valor optimista que escribimos nosotros. Si otra edición lo cambió mientras la request estaba en
 * vuelo, esa edición gana (last-write-wins) y no la pisamos.
 */

const PATCHABLE_FIELDS = ['title', 'description', 'priority', 'assigneeId', 'dueDate'] as const

type PatchableField = (typeof PATCHABLE_FIELDS)[number]

/** Asigna un campo conservando la correlación entre la clave y el tipo de su valor. */
function assign<K extends PatchableField>(task: Task, field: K, value: Task[K]): void {
  task[field] = value
}

/** Devuelve una tarjeta NUEVA con los campos del parche aplicados (no muta la original). */
export function applyPatch(task: Task, patch: TaskPatch): Task {
  const next: Task = { ...task }

  for (const field of PATCHABLE_FIELDS) {
    const value = patch[field]
    if (value !== undefined) assign(next, field, value)
  }

  return next
}

/** Deshace un parche que falló: devuelve a `original` los campos que aún tienen el valor optimista. */
export function revertPatch(current: Task, original: Task, patch: TaskPatch): Task {
  const next: Task = { ...current }

  for (const field of PATCHABLE_FIELDS) {
    if (patch[field] !== undefined && current[field] === patch[field]) {
      assign(next, field, original[field])
    }
  }

  return next
}

/**
 * Adopta lo que el servidor guardó realmente (puede haber normalizado: recortar espacios, etc.)
 * y su `updatedAt`, sin pisar campos que ya cambiaron por otro lado.
 */
export function confirmPatch(current: Task, saved: Task, patch: TaskPatch): Task {
  const next: Task = { ...current, updatedAt: saved.updatedAt }

  for (const field of PATCHABLE_FIELDS) {
    if (patch[field] !== undefined && current[field] === patch[field]) {
      assign(next, field, saved[field])
    }
  }

  return next
}
