import type { Role } from './types'

export interface DemoAccount {
  id: string
  name: string
  email: string
  role: Role
  password: string
}

/**
 * Cuentas de la demostración. Son la fuente única: el servidor simulado crea sus usuarios
 * a partir de esta lista y la pantalla de login las ofrece como atajos (solo si hay mocks activos).
 */
export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  {
    id: 'u_ada',
    name: 'Ada Lovelace',
    email: 'ada@taskflow.dev',
    role: 'admin',
    password: 'demo1234',
  },
  {
    id: 'u_grace',
    name: 'Grace Hopper',
    email: 'grace@taskflow.dev',
    role: 'member',
    password: 'demo1234',
  },
  {
    id: 'u_alan',
    name: 'Alan Turing',
    email: 'alan@taskflow.dev',
    role: 'viewer',
    password: 'demo1234',
  },
]
