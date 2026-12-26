import type { User } from '@/features/auth/domain/types'
import type { Board, Column, Task } from '@/features/boards/domain/types'

/** Si cambia la forma de la base, subir la versión: una base guardada vieja se descarta y se re-siembra. */
export const DB_VERSION = 1

export interface DbUser extends User {
  password: string
}

/** «Tablas» del backend simulado. Es el estado que un servidor real guardaría en su base de datos. */
export interface MockDb {
  version: number
  users: DbUser[]
  boards: Board[]
  columns: Column[]
  tasks: Task[]
  /** token → id de usuario */
  sessions: Record<string, string>
}
