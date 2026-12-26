/** Un validador devuelve el mensaje de error, o `undefined` si el valor es válido. */
export type Validator<T> = (value: T) => string | undefined

export const required =
  (message = 'Este campo es obligatorio'): Validator<string> =>
  (value) =>
    value.trim() === '' ? message : undefined

export const minLength =
  (min: number, message = `Mínimo ${min} caracteres`): Validator<string> =>
  (value) =>
    value.length < min ? message : undefined

export const emailFormat =
  (message = 'Ingresá un email válido'): Validator<string> =>
  (value) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? undefined : message

/** Compara contra otro valor que puede cambiar: por eso recibe un getter, no un valor. */
export const sameAs =
  (other: () => string, message = 'Los valores no coinciden'): Validator<string> =>
  (value) =>
    value === other() ? undefined : message

export const mustBeTrue =
  (message = 'Tenés que aceptar para continuar'): Validator<boolean> =>
  (value) =>
    value ? undefined : message

/** Corre los validadores en orden y devuelve el primer error. */
export function runValidators<T>(
  value: T,
  validators: readonly Validator<T>[],
): string | undefined {
  for (const validate of validators) {
    const message = validate(value)
    if (message) return message
  }
  return undefined
}
