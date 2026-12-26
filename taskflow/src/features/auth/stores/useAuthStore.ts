import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { config } from '@/core/config'
import { isHttpError } from '@/core/http'
import { authApi } from '../api/authApi'
import { can, type Permission } from '../domain/permissions'
import type { Credentials, User } from '../domain/types'

/**
 * Sesión del usuario. Store estilo SETUP: `ref` = state, `computed` = getters, `function` = actions.
 * `token` y `user` se persisten (ver `persist` y app/plugins/persist.ts) para sobrevivir a un reload.
 *
 * Nota de seguridad: guardar el token en localStorage lo expone a XSS. Está bien para esta demo
 * con backend simulado; en producción se prefiere una cookie `HttpOnly` gestionada por el servidor.
 */
export const useAuthStore = defineStore(
  'auth',
  () => {
    const token = ref<string | null>(null)
    const user = ref<User | null>(null)

    const isAuthenticated = computed(() => token.value !== null && user.value !== null)
    const role = computed(() => user.value?.role ?? null)

    function hasPermission(permission: Permission): boolean {
      return can(role.value, permission)
    }

    async function login(credentials: Credentials): Promise<void> {
      const session = await authApi.login(credentials)
      token.value = session.token
      user.value = session.user
    }

    function clearSession(): void {
      token.value = null
      user.value = null
    }

    async function logout(): Promise<void> {
      try {
        await authApi.logout()
      } catch {
        // Si el servidor no responde igual cerramos la sesión local: el usuario pidió salir.
      } finally {
        clearSession()
      }
    }

    async function verifySession(): Promise<void> {
      if (!token.value) return

      try {
        user.value = await authApi.me()
      } catch (error) {
        // 401: el token ya no sirve. Con otros errores (sin red, 500) se conserva la sesión
        // guardada y se reintenta más adelante, en lugar de expulsar al usuario por un corte.
        if (isHttpError(error) && error.status === 401) clearSession()
      }
    }

    // Se valida el token persistido UNA vez por carga de página, y todos los que llamen mientras
    // tanto (guards del router, por ejemplo) esperan esa misma promesa.
    let sessionCheck: Promise<void> | undefined
    function ensureSession(): Promise<void> {
      sessionCheck ??= verifySession()
      return sessionCheck
    }

    return {
      token,
      user,
      isAuthenticated,
      role,
      hasPermission,
      login,
      logout,
      clearSession,
      ensureSession,
    }
  },
  { persist: { key: config.storageKeys.session, pick: ['token', 'user'] } },
)
