import { computed, reactive, ref, shallowRef } from 'vue'
import { runValidators, type Validator } from './validators'

export interface Field<T> {
  value: T
  readonly error: string | undefined
  /** Solo se muestra cuando el usuario ya interactuó con el campo. */
  readonly visibleError: string | undefined
  readonly dirty: boolean
  touched: boolean
  blur: () => void
  reset: () => void
}

/**
 * Un campo con validación. Devuelve un objeto `reactive`: en el template se usa sin `.value`
 * (`<input v-model="email.value">`), y las propiedades calculadas se leen como valores comunes.
 * Pensado para valores primitivos (string, number, boolean).
 *
 * `NoInfer` en los validadores: `T` se deduce SOLO del valor inicial. Sin él, en
 * `useField('', [required()])` los validadores (`Validator<string>`) también aportan candidatos
 * y TypeScript conserva el literal `""` como tipo: `field.value = 'ana'` dejaría de compilar
 * (y `useField(false, [mustBeTrue()])` sería `Field<false>`).
 */
export function useField<T>(
  initial: T,
  validators: readonly Validator<NoInfer<T>>[] = [],
): Field<T> {
  const value = shallowRef(initial)
  const touched = ref(false)

  const error = computed(() => runValidators(value.value, validators))
  const visibleError = computed(() => (touched.value ? error.value : undefined))
  const dirty = computed(() => value.value !== initial)

  function blur() {
    touched.value = true
  }

  function reset() {
    value.value = initial
    touched.value = false
  }

  // `reactive` desenvuelve los refs; el doble cast evita que TypeScript intente
  // reconciliar los tipos genéricos desenvueltos con la interfaz pública `Field<T>`.
  return reactive({
    value,
    touched,
    error,
    visibleError,
    dirty,
    blur,
    reset,
  }) as unknown as Field<T>
}

interface FieldLike {
  readonly error: string | undefined
  touched: boolean
  reset: () => void
}

/** Agrega el estado de varios campos: validez global, "tocar todo" y reinicio. */
export function useForm(fields: Record<string, FieldLike>) {
  const list = Object.values(fields)

  const isValid = computed(() => list.every((field) => field.error === undefined))
  const firstInvalidKey = computed(
    () => Object.keys(fields).find((key) => fields[key]?.error !== undefined) ?? null,
  )

  function touchAll() {
    for (const field of list) field.touched = true
  }

  function reset() {
    for (const field of list) field.reset()
  }

  return { isValid, firstInvalidKey, touchAll, reset }
}
