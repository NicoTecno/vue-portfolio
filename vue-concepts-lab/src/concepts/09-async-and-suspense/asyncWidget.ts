import { defineAsyncComponent } from 'vue'
import { ErrorBox, LoadingBox } from './statusComponents'

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * Crea un componente asíncrono nuevo en cada llamada: cada instancia cachea su resultado,
 * así que para volver a ver el estado "cargando" hay que crear otra.
 */
export function createAsyncWidget(shouldFail: boolean) {
  return defineAsyncComponent({
    loader: async () => {
      await wait(1000) // simula una red lenta
      if (shouldFail) throw new Error('chunk no disponible')
      return import('./SlowWidget.vue')
    },
    loadingComponent: LoadingBox,
    errorComponent: ErrorBox,
    delay: 200, // no mostrar el loading si carga en menos de 200 ms (evita parpadeo)
    timeout: 5000, // pasado este tiempo se considera error
  })
}
