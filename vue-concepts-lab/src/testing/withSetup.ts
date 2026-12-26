import { createApp, defineComponent, h, type App } from 'vue'

/**
 * Ejecuta un composable dentro del `setup()` de un componente real.
 *
 * Los composables que usan `onMounted`, `onScopeDispose`, `inject`, etc. necesitan una
 * instancia activa; llamarlos "a pelo" en un test emite warnings y no limpia nada.
 * Devolvé `app.unmount()` en el `afterEach` (o llamalo al final del test) para disparar la limpieza.
 */
export function withSetup<T>(composable: () => T, configureApp?: (app: App) => void) {
  let result!: T

  const app = createApp(
    defineComponent({
      setup() {
        result = composable()
        return () => h('div')
      },
    }),
  )

  configureApp?.(app)
  app.mount(document.createElement('div'))

  return { result, app }
}

/** Promesa controlable a mano: sirve para ordenar respuestas "async" en un test. */
export function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}
