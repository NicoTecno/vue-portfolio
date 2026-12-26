import { inject, type InjectionKey } from 'vue'

/**
 * Contrato entre la app y el backend simulado.
 *
 * Vive en `core` (y no en `mocks`) a propósito: las features (p. ej. Ajustes) necesitan
 * mostrar y cambiar estos controles, pero no deben depender del servidor simulado.
 * La app lo conecta con `app.provide(SimulationKey, controls)` solo cuando los mocks están activos
 * (inversión de dependencias mediante provide/inject).
 */
export interface SimulationState {
  /** Retardo artificial de cada request, en milisegundos. */
  latencyMs: number
  /** Las escrituras (POST/PATCH/DELETE) fallan con un 500: sirve para ver el rollback optimista. */
  failWrites: boolean
  /** Todas las requests fallan como si no hubiera red. */
  offline: boolean
}

export interface SimulationControls {
  /** Objeto reactivo: la UI puede leerlo directamente en un template. */
  readonly state: SimulationState
  update(patch: Partial<SimulationState>): void
  /** Vuelve a los datos iniciales (conserva las sesiones abiertas). */
  resetData(): void
  /** Invalida todos los tokens: la próxima request devuelve 401. */
  expireSessions(): void
}

/** Lo mínimo que la app necesita de un backend simulado (el servidor de `src/mocks` lo cumple). */
export interface SimulatedBackend {
  fetch: typeof fetch
  controls: SimulationControls
}

export const SimulationKey: InjectionKey<SimulationControls> = Symbol('simulation')

/** Devuelve los controles si hay un backend simulado; `undefined` si se usa una API real. */
export function useSimulation(): SimulationControls | undefined {
  return inject<SimulationControls | undefined>(SimulationKey, undefined)
}
