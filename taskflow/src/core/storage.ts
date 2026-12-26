/** `localStorage` puede no estar disponible (modo privado, políticas del navegador, SSR). */
function getBrowserStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined
  }
}

/**
 * Storage en memoria con la misma interfaz que `localStorage`.
 * Sirve para tests herméticos y para correr la app sin persistir nada.
 */
export function createMemoryStorage(): Storage {
  const data = new Map<string, string>()

  const storage = {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (key: string) => data.get(key) ?? null,
    key: (index: number) => [...data.keys()][index] ?? null,
    removeItem: (key: string) => {
      data.delete(key)
    },
    setItem: (key: string, value: string) => {
      data.set(key, String(value))
    },
  }

  return storage
}

export interface JsonStorage {
  get<T>(key: string, fallback: T): T
  set(key: string, value: unknown): void
  remove(key: string): void
}

/**
 * Acceso a storage tolerante a fallos: JSON corrupto, cuota llena o storage inexistente
 * nunca rompen la app; simplemente se usa el valor por defecto.
 */
export function createJsonStorage(storage: Storage | undefined = getBrowserStorage()): JsonStorage {
  return {
    get<T>(key: string, fallback: T): T {
      try {
        const raw = storage?.getItem(key)
        return raw === null || raw === undefined ? fallback : (JSON.parse(raw) as T)
      } catch {
        return fallback
      }
    },
    set(key, value) {
      try {
        storage?.setItem(key, JSON.stringify(value))
      } catch {
        // Cuota llena o storage bloqueado: la app sigue funcionando sin persistir.
      }
    },
    remove(key) {
      try {
        storage?.removeItem(key)
      } catch {
        // Nada que hacer.
      }
    },
  }
}
