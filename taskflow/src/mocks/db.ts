import type { JsonStorage } from '@/core/storage'
import { createSeedDb } from './seed'
import { DB_VERSION, type MockDb } from './types'

/** Valida lo mínimo para no confiar ciegamente en lo que haya en el storage (puede ser de otra versión). */
function isMockDb(value: unknown): value is MockDb {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Partial<Record<keyof MockDb, unknown>>

  return (
    candidate.version === DB_VERSION &&
    Array.isArray(candidate.users) &&
    Array.isArray(candidate.boards) &&
    Array.isArray(candidate.columns) &&
    Array.isArray(candidate.tasks) &&
    typeof candidate.sessions === 'object' &&
    candidate.sessions !== null
  )
}

/** Carga la base guardada o, si no existe o está corrupta/vieja, siembra una nueva. */
export function loadDb(storage: JsonStorage, key: string, now: Date = new Date()): MockDb {
  const saved = storage.get<unknown>(key, null)
  return isMockDb(saved) ? saved : createSeedDb(now)
}

export function saveDb(storage: JsonStorage, key: string, db: MockDb): void {
  storage.set(key, db)
}
