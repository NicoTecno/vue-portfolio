import { createPinia, type Pinia } from 'pinia'
import { createApp, effectScope, watch, type App as VueApp } from 'vue'
import type { Router, RouterHistory } from 'vue-router'
import { config } from '@/core/config'
import { createHttpClient, setHttpClient } from '@/core/http'
import { SimulationKey, type SimulatedBackend } from '@/core/simulation'
import { useAuthStore } from '@/features/auth'
import { createToast, type ToastApi } from '@/shared/toast'
import App from '../App.vue'
import { createPersistPlugin } from './plugins/persist'
import { toastPlugin } from './plugins/toast'
import { createAppRouter } from './router'
import { clearUserData } from './session'

export interface TaskFlowAppOptions {
  /** Backend simulado. Sin él la app habla con la API real de `config.apiBaseUrl`. */
  backend?: SimulatedBackend
  /** Inyectable: los tests usan `createMemoryHistory()`. */
  history?: RouterHistory
  /** Dónde se guardan los stores persistidos. Por defecto, `localStorage`. */
  storage?: Storage
}

export interface TaskFlowApp {
  app: VueApp
  router: Router
  pinia: Pinia
  toast: ToastApi
}

/**
 * Composition root: el ÚNICO lugar que arma la aplicación y conecta las piezas entre sí.
 * Es una función (no un módulo con efectos) para poder crear una app limpia por cada test.
 *
 * Orden: pinia → toasts → router → cliente HTTP → simulación → router instalado (empieza la
 * navegación inicial, que ya necesita el cliente HTTP para validar una sesión guardada).
 */
export function createTaskFlowApp(options: TaskFlowAppOptions = {}): TaskFlowApp {
  const app = createApp(App)

  const pinia = createPinia()
  pinia.use(createPersistPlugin({ storage: options.storage }))
  app.use(pinia)

  const toast = createToast()
  app.use(toastPlugin, toast)

  const router = createAppRouter({ pinia, history: options.history })

  setHttpClient(
    createHttpClient({
      baseUrl: config.apiBaseUrl,
      fetchImpl: options.backend?.fetch,
      getToken: () => useAuthStore(pinia).token,
      onUnauthorized: () => {
        const auth = useAuthStore(pinia)
        // Sin sesión (p. ej. credenciales incorrectas en el login) un 401 no significa «expiró».
        if (!auth.isAuthenticated) return

        auth.clearSession()
        toast.info('Tu sesión expiró. Iniciá sesión de nuevo.')
        void router.replace({
          name: 'login',
          query: { redirect: router.currentRoute.value.fullPath },
        })
      },
    }),
  )

  // Inversión de dependencias: las features reciben los controles de la simulación por provide/inject
  // y no saben que existe `src/mocks`.
  if (options.backend) app.provide(SimulationKey, options.backend.controls)

  // Cuando la sesión termina, por el motivo que sea (cerrar sesión, 401, token vencido), se olvidan
  // los datos de esa persona. Un único watcher cubre todos los caminos.
  const sessionScope = effectScope(true)
  sessionScope.run(() => {
    const auth = useAuthStore(pinia)
    watch(
      () => auth.isAuthenticated,
      (isAuthenticated) => {
        if (!isAuthenticated) clearUserData(pinia)
      },
    )
  })
  app.onUnmount(() => sessionScope.stop())

  app.use(router)

  return { app, router, pinia, toast }
}
