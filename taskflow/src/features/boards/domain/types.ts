export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const

export type TaskPriority = (typeof TASK_PRIORITIES)[number]

export const PRIORITY_LABELS: Readonly<Record<TaskPriority, string>> = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
}

export function isTaskPriority(value: unknown): value is TaskPriority {
  return typeof value === 'string' && (TASK_PRIORITIES as readonly string[]).includes(value)
}

export interface Task {
  id: string
  boardId: string
  columnId: string
  title: string
  description: string
  priority: TaskPriority
  assigneeId: string | null
  /** `YYYY-MM-DD` (fecha local, sin hora). */
  dueDate: string | null
  /** ISO 8601. */
  createdAt: string
  updatedAt: string
}

/**
 * Una columna guarda el ORDEN de sus tarjetas como una lista de ids (`taskIds`).
 * Las tarjetas viven aparte y se buscan por id: mover una tarjeta es reordenar ids,
 * sin tocar ni duplicar datos.
 */
export interface Column {
  id: string
  boardId: string
  title: string
  taskIds: readonly string[]
}

export interface Board {
  id: string
  name: string
  description: string
  ownerId: string
  createdAt: string
}

export interface BoardSummary extends Board {
  taskCount: number
}

export interface BoardDetail {
  board: Board
  columns: Column[]
  tasks: Task[]
}

export interface BoardDraft {
  name: string
  description?: string
}

export interface TaskDraft {
  title: string
  description?: string
  priority?: TaskPriority
  assigneeId?: string | null
  dueDate?: string | null
}

export type TaskPatch = Partial<
  Pick<Task, 'title' | 'description' | 'priority' | 'assigneeId' | 'dueDate'>
>
