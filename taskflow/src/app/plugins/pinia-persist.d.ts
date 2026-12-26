import type { StateTree } from 'pinia'

/*
 * Aumentación de tipos de Pinia: agrega la opción `persist` a `defineStore(...)`.
 * Es un archivo `.d.ts` a propósito: solo existe para el compilador, así que no cuenta en el
 * chequeo de «parámetros sin usar». La implementación está en `persist.ts`.
 *
 *   defineStore('auth', () => { … }, { persist: { key: 'taskflow:session', pick: ['token', 'user'] } })
 *
 * `pick` está tipado contra el state real del store: un nombre inexistente no compila.
 */
declare module 'pinia' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  export interface DefineStoreOptionsBase<S extends StateTree, Store> {
    persist?: {
      /** Clave bajo la que se guarda en el storage. */
      key: string
      /** Propiedades del state a persistir. Por defecto, todo el state. */
      pick?: ReadonlyArray<keyof S & string>
    }
  }
}
