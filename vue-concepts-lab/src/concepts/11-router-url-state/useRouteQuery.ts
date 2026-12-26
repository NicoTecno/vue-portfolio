import { computed, type WritableComputedRef } from 'vue'
import { useRoute, useRouter, type LocationQueryValue } from 'vue-router'

export interface QueryCodec<T> {
  /** Devuelve `undefined` cuando el texto de la URL no es válido: se usa el valor por defecto. */
  parse: (raw: string) => T | undefined
  serialize: (value: T) => string
}

export const stringCodec: QueryCodec<string> = {
  parse: (raw) => raw,
  serialize: (value) => value,
}

export const numberCodec: QueryCodec<number> = {
  parse: (raw) => {
    const parsed = Number(raw)
    return raw.trim() !== '' && Number.isFinite(parsed) ? parsed : undefined
  },
  serialize: (value) => String(value),
}

/**
 * Un parámetro de la query string como si fuera un ref.
 * - Leer: toma el valor de la URL (o el default si falta o es inválido).
 * - Escribir: hace `router.replace` (sin ensuciar el historial) y omite el parámetro si
 *   es igual al default, para mantener URLs limpias.
 */
export function useRouteQuery<T>(
  key: string,
  defaultValue: T,
  codec: QueryCodec<T>,
): WritableComputedRef<T> {
  const route = useRoute()
  const router = useRouter()

  return computed<T>({
    get() {
      const raw = route.query[key]
      const first: LocationQueryValue | undefined = Array.isArray(raw) ? raw[0] : raw
      if (first === null || first === undefined) return defaultValue
      return codec.parse(first) ?? defaultValue
    },
    set(value) {
      const query = { ...route.query }
      const serialized = codec.serialize(value)

      if (serialized === codec.serialize(defaultValue)) delete query[key]
      else query[key] = serialized

      void router.replace({ query })
    },
  })
}

export const useStringQuery = (key: string, defaultValue = '') =>
  useRouteQuery(key, defaultValue, stringCodec)

export const useNumberQuery = (key: string, defaultValue: number) =>
  useRouteQuery(key, defaultValue, numberCodec)
