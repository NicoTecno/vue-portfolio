import { shallowRef, type InjectionKey } from 'vue'
import { injectStrict } from '../composables/injectStrict'

export type ToastKind = 'info' | 'success' | 'error'

export interface Toast {
  readonly id: number
  readonly kind: ToastKind
  readonly message: string
}

export interface ToastOptions {
  kind?: ToastKind
  /** Milisegundos hasta que se cierra sola. `0` = no se cierra hasta que el usuario lo haga. */
  duration?: number
}

export interface ToastApi {
  /** Lista reactiva (inmutable) de toasts visibles. */
  readonly toasts: readonly Toast[]
  show(message: string, options?: ToastOptions): number
  info(message: string, options?: Omit<ToastOptions, 'kind'>): number
  success(message: string, options?: Omit<ToastOptions, 'kind'>): number
  error(message: string, options?: Omit<ToastOptions, 'kind'>): number
  dismiss(id: number): void
  clear(): void
}

export interface ToastDefaults {
  duration?: number
  errorDuration?: number
  maxVisible?: number
}

export const ToastKey: InjectionKey<ToastApi> = Symbol('toast')

/** Acceso al sistema de notificaciones desde cualquier componente. */
export function useToast(): ToastApi {
  return injectStrict(ToastKey, 'useToast')
}

/** Crea el estado y las reglas de las notificaciones (timers, límite visible, cierre manual). */
export function createToast(defaults: ToastDefaults = {}): ToastApi {
  const { duration = 4000, errorDuration = 7000, maxVisible = 4 } = defaults

  const list = shallowRef<readonly Toast[]>([])
  const timers = new Map<number, ReturnType<typeof setTimeout>>()
  let nextId = 1

  function clearTimer(id: number) {
    const timer = timers.get(id)
    if (timer === undefined) return
    clearTimeout(timer)
    timers.delete(id)
  }

  function dismiss(id: number) {
    clearTimer(id)
    list.value = list.value.filter((toast) => toast.id !== id)
  }

  function show(message: string, options: ToastOptions = {}): number {
    const kind = options.kind ?? 'info'
    const id = nextId++

    const next = [...list.value, { id, kind, message }]
    const overflow = Math.max(0, next.length - maxVisible)
    for (const dropped of next.slice(0, overflow)) clearTimer(dropped.id)
    list.value = next.slice(overflow)

    const ms = options.duration ?? (kind === 'error' ? errorDuration : duration)
    if (ms > 0)
      timers.set(
        id,
        setTimeout(() => dismiss(id), ms),
      )

    return id
  }

  function clear() {
    for (const id of [...timers.keys()]) clearTimer(id)
    list.value = []
  }

  return {
    get toasts() {
      return list.value
    },
    show,
    info: (message, options) => show(message, { ...options, kind: 'info' }),
    success: (message, options) => show(message, { ...options, kind: 'success' }),
    error: (message, options) => show(message, { ...options, kind: 'error' }),
    dismiss,
    clear,
  }
}
