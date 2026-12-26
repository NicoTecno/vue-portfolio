import { onScopeDispose, ref, shallowRef, toValue, watch, type MaybeRefOrGetter } from 'vue'

export type AsyncStatus = 'idle' | 'pending' | 'success' | 'error'

export interface UseAsyncDataOptions {
  /** Ejecuta la primera carga al crearse. Por defecto `true`. */
  immediate?: boolean
}

/**
 * Carga asíncrona reactiva: re-ejecuta `fetcher` cuando cambia `arg`,
 * cancela la request anterior y descarta respuestas obsoletas.
 */
export function useAsyncData<TData, TArg>(
  fetcher: (arg: TArg, signal: AbortSignal) => Promise<TData>,
  arg: MaybeRefOrGetter<TArg>,
  { immediate = true }: UseAsyncDataOptions = {},
) {
  const data = shallowRef<TData>()
  const error = shallowRef<Error>()
  const status = ref<AsyncStatus>('idle')

  let controller: AbortController | undefined

  async function run(): Promise<void> {
    controller?.abort()
    const current = new AbortController()
    controller = current

    status.value = 'pending'
    error.value = undefined

    try {
      const result = await fetcher(toValue(arg), current.signal)
      if (current.signal.aborted) return // llegó tarde: ya hay una request más nueva
      data.value = result
      status.value = 'success'
    } catch (reason) {
      if (current.signal.aborted) return
      error.value = reason instanceof Error ? reason : new Error(String(reason))
      status.value = 'error'
    }
  }

  const stopWatch = watch(() => toValue(arg), run, { immediate })

  onScopeDispose(() => {
    stopWatch()
    controller?.abort()
  })

  return { data, error, status, refresh: run }
}
