import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDebouncedValue } from '@/shared/composables/useDebouncedValue'
import { useRouteQuery } from '@/shared/composables/useRouteQuery'
import {
  DEFAULT_FILTERS,
  isFiltering,
  parsePriorityFilter,
  type TaskFilters,
} from '../domain/filters'

const FILTER_KEYS = ['q', 'priority', 'assignee'] as const

/**
 * Filtros del tablero, guardados en la URL (`?q=…&priority=high&assignee=u_ada`):
 * se pueden compartir, sobreviven a un reload y el botón «atrás» funciona.
 *
 * El texto de búsqueda es el caso delicado. Si el input escribiera directo en la URL, cada tecla
 * sería una navegación. Por eso el input usa un `ref` local (respuesta inmediata), que se vuelca a la
 * URL con debounce; y los cambios que vienen de la URL (atrás/adelante, «quitar filtros») vuelven al
 * input. `lastWritten` evita el rebote: ignora el eco de lo que acabamos de escribir nosotros.
 */
export function useBoardFilters(searchDelayMs = 250) {
  const route = useRoute()
  const router = useRouter()

  const query = useRouteQuery('q', DEFAULT_FILTERS.q)
  const priorityParam = useRouteQuery('priority', DEFAULT_FILTERS.priority)
  const assignee = useRouteQuery('assignee', DEFAULT_FILTERS.assignee)

  const search = ref(query.value)
  const debouncedSearch = useDebouncedValue(search, searchDelayMs)
  let lastWritten = query.value

  watch(debouncedSearch, (value) => {
    if (value === query.value) return
    lastWritten = value
    query.value = value
  })

  watch(query, (value) => {
    if (value === lastWritten) return
    lastWritten = value
    search.value = value
  })

  // La URL es entrada del usuario: cualquier prioridad desconocida vuelve a «todas».
  const priority = computed<TaskFilters['priority']>({
    get: () => parsePriorityFilter(priorityParam.value),
    set: (value) => {
      priorityParam.value = value
    },
  })

  const filters = computed<TaskFilters>(() => ({
    q: query.value,
    priority: priority.value,
    assignee: assignee.value,
  }))

  const active = computed(() => isFiltering(filters.value))

  /**
   * Quita los tres filtros con UN solo `replace`: varios seguidos leerían la misma URL vieja y se
   * pisarían entre sí.
   */
  function clear(): void {
    const next = { ...route.query }
    for (const key of FILTER_KEYS) delete next[key]

    lastWritten = ''
    search.value = ''
    void router.replace({ query: next })
  }

  return { search, priority, assignee, filters, active, clear }
}
