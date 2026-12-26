import type { App, Plugin } from 'vue'
import { ToastKey, type ToastApi } from '@/shared/toast'

/**
 * Plugin de Vue (`app.use(toastPlugin, toast)`): deja el sistema de notificaciones disponible para
 * `useToast()` en cualquier componente. Se crea la instancia afuera para que código que no es un
 * componente (como el manejo global de «sesión vencida») también pueda mostrar avisos.
 */
export const toastPlugin: Plugin<[ToastApi]> = {
  install(app: App, api: ToastApi) {
    app.provide(ToastKey, api)
  },
}
