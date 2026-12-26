import { isTaskPriority, type Task, type TaskPriority } from './types'

export interface TaskFilters {
  /** Texto a buscar en título y descripción. */
  q: string
  priority: TaskPriority | 'all'
  /** `'all'`, `'none'` (sin asignar) o el id de una persona. */
  assignee: string
}

export const DEFAULT_FILTERS: Readonly<TaskFilters> = { q: '', priority: 'all', assignee: 'all' }

/** Minúsculas y sin tildes: «revisión» coincide con «REVISION». */
function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

/** La URL es entrada del usuario: cualquier valor desconocido vuelve a «todas». */
export function parsePriorityFilter(value: string): TaskFilters['priority'] {
  return isTaskPriority(value) ? value : 'all'
}

export function isFiltering(filters: TaskFilters): boolean {
  return filters.q.trim() !== '' || filters.priority !== 'all' || filters.assignee !== 'all'
}

function matchesFilters(task: Task, filters: TaskFilters): boolean {
  const query = normalize(filters.q)
  if (query !== '' && !normalize(`${task.title} ${task.description}`).includes(query)) return false

  if (filters.priority !== 'all' && task.priority !== filters.priority) return false

  if (filters.assignee === 'none') return task.assigneeId === null
  if (filters.assignee !== 'all') return task.assigneeId === filters.assignee

  return true
}

/** Sin filtros activos devuelve la MISMA lista (misma referencia): no hay trabajo ni re-render extra. */
export function filterTasks(tasks: readonly Task[], filters: TaskFilters): readonly Task[] {
  return isFiltering(filters) ? tasks.filter((task) => matchesFilters(task, filters)) : tasks
}
