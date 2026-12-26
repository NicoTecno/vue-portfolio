import { getCurrentScope, onScopeDispose, toValue, watch, type MaybeRefOrGetter } from 'vue'

type Target = EventTarget | null | undefined

/**
 * Agrega un listener y lo remueve solo: al destruirse el scope, al cambiar el target
 * (acepta un ref a un elemento) o al llamar a la función devuelta.
 */
export function useEventListener<E extends Event = Event>(
  target: MaybeRefOrGetter<Target>,
  type: string,
  handler: (event: E) => void,
  options?: AddEventListenerOptions,
): () => void {
  let cleanup = () => {}

  const stopWatch = watch(
    () => toValue(target),
    (element) => {
      cleanup()
      if (!element) return

      const listener = handler as EventListener
      element.addEventListener(type, listener, options)
      cleanup = () => element.removeEventListener(type, listener, options)
    },
    // `immediate` registra ya mismo si el target existe; `flush: 'post'` espera al DOM
    // cuando el target es un template ref que se resuelve después del montaje.
    { immediate: true, flush: 'post' },
  )

  function stop() {
    stopWatch()
    cleanup()
    cleanup = () => {}
  }

  if (getCurrentScope()) onScopeDispose(stop)
  return stop
}
