import { getHttpClient } from '@/core/http'
import type { MoveTarget } from '../domain/columns'
import type {
  BoardDetail,
  BoardDraft,
  BoardSummary,
  Task,
  TaskDraft,
  TaskPatch,
} from '../domain/types'

/** Una tarjeta nueva siempre pertenece a una columna. */
export interface NewTaskRequest extends TaskDraft {
  columnId: string
}

// Los ids vienen de la URL o de la UI: se codifican para que nunca puedan alterar la ruta pedida.
const seg = encodeURIComponent

/** Acceso a la API de tableros y tarjetas. Funciones finas, sin estado (ver `auth/api/authApi.ts`). */
export const boardsApi = {
  list: (signal?: AbortSignal) => getHttpClient().get<BoardSummary[]>('/boards', { signal }),
  get: (boardId: string, signal?: AbortSignal) =>
    getHttpClient().get<BoardDetail>(`/boards/${seg(boardId)}`, { signal }),
  create: (draft: BoardDraft) => getHttpClient().post<BoardSummary>('/boards', draft),
  remove: (boardId: string) => getHttpClient().delete(`/boards/${seg(boardId)}`),

  createTask: (boardId: string, request: NewTaskRequest) =>
    getHttpClient().post<Task>(`/boards/${seg(boardId)}/tasks`, request),
  updateTask: (taskId: string, patch: TaskPatch) =>
    getHttpClient().patch<Task>(`/tasks/${seg(taskId)}`, patch),
  moveTask: (taskId: string, target: MoveTarget) =>
    getHttpClient().post<Task>(`/tasks/${seg(taskId)}/move`, target),
  removeTask: (taskId: string) => getHttpClient().delete(`/tasks/${seg(taskId)}`),
}
