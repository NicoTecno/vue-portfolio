import { getHttpClient } from '@/core/http'
import type { Credentials, Session, User } from '../domain/types'

/**
 * Capa de acceso a la API: funciones finas con tipos de entrada/salida.
 * No tienen estado ni lógica de UI; el cliente HTTP se pide en cada llamada (`getHttpClient()`),
 * así los tests pueden reemplazarlo sin tocar este archivo.
 */
export const authApi = {
  login: (credentials: Credentials) => getHttpClient().post<Session>('/auth/login', credentials),
  logout: () => getHttpClient().post<void>('/auth/logout'),
  me: (signal?: AbortSignal) => getHttpClient().get<User>('/auth/me', { signal }),
}
