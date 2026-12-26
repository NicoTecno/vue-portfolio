import { getHttpClient } from '@/core/http'
import type { Role, User } from '@/features/auth'

/** Acceso a la API del equipo. Funciones finas, sin estado (ver `auth/api/authApi.ts`). */
export const teamApi = {
  list: (signal?: AbortSignal) => getHttpClient().get<User[]>('/users', { signal }),
  updateRole: (userId: string, role: Role) =>
    getHttpClient().patch<User>(`/users/${encodeURIComponent(userId)}`, { role }),
}
