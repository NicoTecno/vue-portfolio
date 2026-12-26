import { ref, watch, type Ref } from 'vue'
import { useEventListener } from './useEventListener'

/**
 * Ref persistido en `localStorage` (JSON). Se sincroniza entre pestañas mediante el evento
 * `storage` y tolera JSON corrupto o almacenamiento no disponible.
 */
export function useLocalStorage<T>(
  key: string,
  defaultValue: T,
  storage: Storage = window.localStorage,
): Ref<T> {
  function read(): T {
    try {
      const raw = storage.getItem(key)
      return raw === null ? defaultValue : (JSON.parse(raw) as T)
    } catch {
      return defaultValue
    }
  }

  const state = ref(read()) as Ref<T>

  watch(
    state,
    (value) => {
      try {
        storage.setItem(key, JSON.stringify(value))
      } catch {
        // Cuota llena o modo privado: la app sigue funcionando sin persistir.
      }
    },
    { deep: true },
  )

  // El evento `storage` solo se dispara en las OTRAS pestañas, así que no hay bucle.
  useEventListener<StorageEvent>(window, 'storage', (event) => {
    if (event.key === key && event.storageArea === storage) state.value = read()
  })

  return state
}
