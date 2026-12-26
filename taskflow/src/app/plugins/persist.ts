import type { PiniaPlugin, StateTree } from 'pinia'
import { createJsonStorage } from '@/core/storage'

export interface PersistPluginOptions {
  /** Storage a usar. Por defecto, `localStorage` (si existe). */
  storage?: Storage
}

function pickKeys(source: Record<string, unknown>, keys: readonly string[] | undefined): StateTree {
  if (!keys) return { ...source }
  return Object.fromEntries(keys.filter((key) => key in source).map((key) => [key, source[key]]))
}

/**
 * Plugin de Pinia: cualquier store que declare `persist: { key, pick? }` se hidrata al crearse
 * y se guarda ante cada cambio de su state.
 *
 * Los plugins se ejecutan una vez por store, justo después de su setup; por eso hidratar con
 * `$patch` acá ya encuentra el state armado. `$subscribe` con `detached: true` evita que la
 * suscripción muera cuando se desmonta el componente que casualmente creó el store.
 */
export function createPersistPlugin(options: PersistPluginOptions = {}): PiniaPlugin {
  const storage = createJsonStorage(options.storage)

  return ({ store, options: storeOptions }) => {
    const persist = storeOptions.persist
    if (!persist) return

    const saved = storage.get<unknown>(persist.key, null)
    if (typeof saved === 'object' && saved !== null && !Array.isArray(saved)) {
      store.$patch(pickKeys(saved as Record<string, unknown>, persist.pick))
    }

    store.$subscribe(
      (_mutation, state) => {
        storage.set(persist.key, pickKeys(state as Record<string, unknown>, persist.pick))
      },
      { detached: true },
    )
  }
}
