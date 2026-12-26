export type Role = 'admin' | 'member' | 'viewer'

export const ROLES: readonly Role[] = ['admin', 'member', 'viewer']

export const ROLE_LABELS: Readonly<Record<Role, string>> = {
  admin: 'Administración',
  member: 'Miembro',
  viewer: 'Solo lectura',
}

export interface User {
  id: string
  name: string
  email: string
  role: Role
}

export interface Credentials {
  email: string
  password: string
}

export interface Session {
  token: string
  user: User
}
