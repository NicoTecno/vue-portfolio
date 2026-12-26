import type { User } from '@/features/auth/domain/types'
import type { Column, Task } from '@/features/boards/domain/types'

let counter = 0
const nextId = (prefix: string) => `${prefix}_${++counter}`

/** Fábricas de datos de prueba: defaults razonables, y cada test solo declara lo que le importa. */
export function buildUser(overrides: Partial<User> = {}): User {
  const id = overrides.id ?? nextId('u')
  return { id, name: `Usuario ${id}`, email: `${id}@test.dev`, role: 'member', ...overrides }
}

export function buildTask(overrides: Partial<Task> = {}): Task {
  const id = overrides.id ?? nextId('t')
  return {
    id,
    boardId: 'b_test',
    columnId: 'c_test',
    title: `Tarea ${id}`,
    description: '',
    priority: 'medium',
    assigneeId: null,
    dueDate: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

export function buildColumn(overrides: Partial<Column> = {}): Column {
  const id = overrides.id ?? nextId('c')
  return { id, boardId: 'b_test', title: `Columna ${id}`, taskIds: [], ...overrides }
}
