import { createMemoryHistory } from 'vue-router'
import { createTaskFlowApp, type TaskFlowApp } from '@/app/createApp'
import { createMemoryStorage } from '@/core/storage'
import { createMockApi, type MockApi, type MockApiOptions } from '@/mocks'
import { eventually, submit, typeInto } from './dom'

export interface BootOptions extends Omit<MockApiOptions, 'storage'> {
  /** Ruta inicial. Por defecto `/`. */
  path?: string
  /**
   * «El navegador»: guarda la sesión y la base simulada. Pasar el mismo `storage` a dos `bootApp`
   * equivale a recargar la página.
   */
  storage?: Storage
}

export interface BootedApp extends TaskFlowApp {
  api: MockApi
  host: HTMLElement
  storage: Storage
  unmount(): void
}

/**
 * Arranca la aplicación REAL (composition root incluido) con un backend simulado hermético:
 * storage en memoria, sin latencia y con historial en memoria. Sirve para tests de integración.
 */
export async function bootApp(options: BootOptions = {}): Promise<BootedApp> {
  const { path = '/', storage = createMemoryStorage(), ...apiOptions } = options

  const api = createMockApi({ storage, latencyMs: 0, ...apiOptions })
  const booted = createTaskFlowApp({ backend: api, history: createMemoryHistory(), storage })

  await booted.router.push(path)
  await booted.router.isReady()

  const host = document.createElement('div')
  document.body.append(host)
  booted.app.mount(host)

  let unmounted = false

  return {
    ...booted,
    api,
    host,
    storage,
    unmount() {
      if (unmounted) return // es idempotente: un test puede desmontar antes y el afterEach otra vez
      unmounted = true
      booted.toast.clear() // cancela los timers de los avisos pendientes
      booted.app.unmount()
      host.remove()
    },
  }
}

/** Completa y envía el formulario de login, y espera a que la app salga de `/login`. */
export async function signIn(app: BootedApp, email: string, password = 'demo1234'): Promise<void> {
  const emailField = await eventually(() => {
    const field = app.host.querySelector<HTMLInputElement>('input[type="email"]')
    if (!field) throw new Error('No se encontró el campo de email')
    return field
  })
  const passwordField = app.host.querySelector<HTMLInputElement>('input[type="password"]')
  const form = app.host.querySelector<HTMLFormElement>('form')
  if (!passwordField || !form) throw new Error('El formulario de login está incompleto')

  typeInto(emailField, email)
  typeInto(passwordField, password)
  submit(form)

  await eventually(() => {
    if (app.router.currentRoute.value.name === 'login') throw new Error('Todavía en /login')
  })
}
