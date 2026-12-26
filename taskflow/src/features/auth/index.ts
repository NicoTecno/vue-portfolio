/*
 * API pública de la feature `auth`. Las demás capas importan SOLO desde acá
 * (la regla de ESLint `no-restricted-imports` lo hace cumplir entre features).
 * Las vistas no se exportan: se cargan bajo demanda desde `authRoutes`.
 */
export { ROLES, ROLE_LABELS } from './domain/types'
export type { Role, User } from './domain/types'
export { PERMISSION_LABELS, PERMISSIONS } from './domain/permissions'
export type { Permission } from './domain/permissions'
export { safeRedirectPath } from './domain/redirect'
export { authRoutes } from './routes'
export { useAuthStore } from './stores/useAuthStore'
