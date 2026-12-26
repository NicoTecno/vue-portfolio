import { inject, type InjectionKey } from 'vue'

/**
 * `inject` que falla con un mensaje claro cuando falta el proveedor, en vez de devolver
 * `undefined` y romper más tarde en un lugar difícil de rastrear.
 */
export function injectStrict<T>(key: InjectionKey<T>, consumer: string): T {
  // Con un segundo argumento Vue no emite su warning «injection not found»: el error es nuestro.
  const value = inject<T | undefined>(key, undefined)

  if (value === undefined) {
    throw new Error(
      `${consumer}() necesita un proveedor de «${key.description ?? 'contexto'}» en un componente ancestro.`,
    )
  }

  return value
}
