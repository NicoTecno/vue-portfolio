import { computed, type WritableComputedRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'

/**
 * Enlaza un texto con un parámetro de la query string (`?q=…`).
 *
 * Estado en la URL = compartible, recargable y con el botón "atrás" funcionando.
 * Usa `replace` (no `push`) para no llenar el historial con cada filtro que se toca.
 * Un valor vacío o igual al default se quita de la URL para mantenerla limpia.
 */
export function useRouteQuery(key: string, defaultValue = ''): WritableComputedRef<string> {
  const route = useRoute()
  const router = useRouter()

  return computed({
    get() {
      const raw = route.query[key]
      const value = Array.isArray(raw) ? raw[0] : raw
      return value ?? defaultValue
    },
    set(value) {
      const query = { ...route.query }

      if (value === '' || value === defaultValue) delete query[key]
      else query[key] = value

      void router.replace({ query })
    },
  })
}
