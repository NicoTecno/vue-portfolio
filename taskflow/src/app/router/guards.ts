import type { Pinia } from 'pinia'
import type { Router } from 'vue-router'
import { safeRedirectPath, useAuthStore } from '@/features/auth'

/**
 * Guards globales: autenticación y permisos, decididos con el `meta` de las rutas.
 *
 * Ocultar un enlace en el menú NO protege nada (alguien puede escribir la URL): la protección real
 * es este guard, y la del dato real es el backend (el servidor simulado también valida permisos).
 */
export function installGuards(router: Router, pinia: Pinia): void {
  router.beforeEach(async (to) => {
    const auth = useAuthStore(pinia)

    // Si hay un token guardado de una visita anterior, se valida UNA vez antes de decidir.
    await auth.ensureSession()

    if (to.meta.guestOnly && auth.isAuthenticated) {
      // Ya tiene sesión: a donde quería ir (si es una ruta interna segura) o al inicio.
      return safeRedirectPath(to.query.redirect)
    }

    if (to.meta.requiresAuth && !auth.isAuthenticated) {
      return { name: 'login', query: { redirect: to.fullPath } }
    }

    if (to.meta.permission && !auth.hasPermission(to.meta.permission)) {
      return { name: 'forbidden' }
    }

    return true
  })

  router.afterEach((to) => {
    document.title = to.meta.title ? `${to.meta.title} · TaskFlow` : 'TaskFlow'
  })
}
