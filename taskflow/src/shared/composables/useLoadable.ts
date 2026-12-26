import { computed, getCurrentScope, onScopeDispose, ref, shallowRef } from 'vue'
import { getErrorMessage, isAbortError } from '@/core/http'

export type LoadStatus = 'idle' | 'loading' | 'success' | 'error'

/**
 * Estado de una carga asíncrona (idle → loading → success | error) con dos garantías:
 * - cada `run()` cancela el anterior (AbortController), así que nunca gana una respuesta vieja;
 * - las cancelaciones no se tratan como errores.
 *
 * No guarda los datos: eso lo decide quien lo usa (típicamente un store), que puede
 * además modificarlos de forma optimista sin pelearse con este composable.
 */
export function useLoadable() {
  const status = ref<LoadStatus>('idle')
  const failure = shallowRef<unknown>(null)
  const error = computed(() =>
    failure.value === null
      ? null
      : getErrorMessage(failure.value, 'No se pudo cargar la información'),
  )
  const isLoading = computed(() => status.value === 'loading')

  let controller: AbortController | undefined

  /** Devuelve el resultado, o `undefined` si falló o quedó obsoleta (mirá `status` / `error`). */
  async function run<T>(task: (signal: AbortSignal) => Promise<T>): Promise<T | undefined> {
    controller?.abort()
    const current = new AbortController()
    controller = current

    status.value = 'loading'
    failure.value = null

    try {
      const result = await task(current.signal)
      if (current.signal.aborted) return undefined // otra carga la reemplazó
      status.value = 'success'
      return result
    } catch (reason) {
      if (current.signal.aborted) return undefined // reemplazada o cancelada: el estado ya no es de esta carga
      if (isAbortError(reason)) {
        status.value = 'idle'
        return undefined
      }
      failure.value = reason
      status.value = 'error'
      return undefined
    }
  }

  function cancel() {
    controller?.abort()
    controller = undefined
    if (status.value === 'loading') status.value = 'idle'
  }

  function reset() {
    cancel()
    status.value = 'idle'
    failure.value = null
  }

  if (getCurrentScope()) onScopeDispose(cancel)

  return { status, failure, error, isLoading, run, cancel, reset }
}
