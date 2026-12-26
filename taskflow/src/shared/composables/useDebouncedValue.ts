import {
  getCurrentScope,
  onScopeDispose,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue'

/**
 * Copia "retrasada" de una fuente reactiva: solo publica el último valor
 * después de `delay` ms sin cambios.
 */
export function useDebouncedValue<T>(source: MaybeRefOrGetter<T>, delay = 300): Readonly<Ref<T>> {
  const debounced = shallowRef(toValue(source))
  let timer: ReturnType<typeof setTimeout> | undefined

  watch(
    () => toValue(source),
    (value) => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        debounced.value = value
      }, delay)
    },
  )

  if (getCurrentScope()) onScopeDispose(() => clearTimeout(timer))

  return debounced
}
