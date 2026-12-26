import type { Role } from './types'

export const PERMISSIONS = [
  'board:create',
  'board:delete',
  'task:write',
  'team:view',
  'team:manage',
] as const

export type Permission = (typeof PERMISSIONS)[number]

export const PERMISSION_LABELS: Readonly<Record<Permission, string>> = {
  'board:create': 'Crear tableros',
  'board:delete': 'Eliminar tableros',
  'task:write': 'Crear, editar y mover tarjetas',
  'team:view': 'Ver al equipo',
  'team:manage': 'Cambiar los roles del equipo',
}

const PERMISSIONS_BY_ROLE: Readonly<Record<Role, readonly Permission[]>> = {
  admin: PERMISSIONS,
  member: ['board:create', 'task:write'],
  viewer: [],
}

/**
 * Única fuente de verdad de «quién puede qué». La UI la usa para ocultar o deshabilitar acciones
 * y el servidor simulado para rechazarlas: ocultar un botón NUNCA reemplaza validar en el backend.
 */
export function can(role: Role | null | undefined, permission: Permission): boolean {
  return role ? PERMISSIONS_BY_ROLE[role].includes(permission) : false
}
