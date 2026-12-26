/** Un validador devuelve el mensaje de error, o `undefined` si el valor es válido. */
export type Validator<T> = (value: T) => string | undefined

export const required =
  (message = 'Este campo es obligatorio'): Validator<string> =>
  (value) =>
    value.trim() === '' ? message : undefined

export const minLength =
  (min: number, message = `Mínimo ${min} caracteres`): Validator<string> =>
  (value) =>
    value.trim().length < min ? message : undefined

export const maxLength =
  (max: number, message = `Máximo ${max} caracteres`): Validator<string> =>
  (value) =>
    value.length > max ? message : undefined

export const emailFormat =
  (message = 'Ingresá un email válido'): Validator<string> =>
  (value) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? undefined : message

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
