import { computed, reactive, ref, shallowRef } from 'vue'
import { runValidators, type Validator } from '../utils/validators'

export interface Field<T> {
  value: T
  readonly error: string | undefined
  /** Solo se muestra cuando el usuario ya interactuó con el campo. */
  readonly visibleError: string | undefined
  readonly dirty: boolean
  touched: boolean
  blur: () => void
  /** Vuelve al valor inicial; con un argumento, redefine cuál es el valor inicial. */
  reset: (nextInitial?: T) => void
}

/**
 * Un campo con validación. Devuelve un objeto `reactive`: en el template se usa sin `.value`
 * (`<BaseInput v-model="title.value">`) y las propiedades calculadas se leen como valores comunes.
 * Pensado para valores primitivos (string, number, boolean).
 *
 * `NoInfer` en los validadores: `T` se deduce SOLO del valor inicial. Sin él, en
 * `useField('', [required()])` los validadores (`Validator<string>`) también aportan candidatos
 * y TypeScript conserva el literal `""` como tipo: `email.value = 'ada'` dejaría de compilar.
 */
export function useField<T>(
  initialValue: T,
  validators: readonly Validator<NoInfer<T>>[] = [],
): Field<T> {
  let initial = initialValue
  const value = shallowRef(initial)
  const touched = ref(false)
  // `initial` no es reactivo, así que `dirty` necesita un ref que cambie cuando se redefine.
  const baseline = shallowRef(initial)

  const error = computed(() => runValidators(value.value, validators))
  const visibleError = computed(() => (touched.value ? error.value : undefined))
  const dirty = computed(() => value.value !== baseline.value)

  function blur() {
    touched.value = true
  }

  function reset(nextInitial?: T) {
    if (nextInitial !== undefined) initial = nextInitial
    value.value = initial
    baseline.value = initial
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
  readonly dirty: boolean
  touched: boolean
  reset: () => void
}

/** Agrega el estado de varios campos: validez global, "tocar todo" y reinicio. */
export function useForm(fields: Record<string, FieldLike>) {
  const list = Object.values(fields)

  const isValid = computed(() => list.every((field) => field.error === undefined))
  const isDirty = computed(() => list.some((field) => field.dirty))
  const firstInvalidKey = computed(
    () => Object.keys(fields).find((key) => fields[key]?.error !== undefined) ?? null,
  )

  function touchAll() {
    for (const field of list) field.touched = true
  }

  function reset() {
    for (const field of list) field.reset()
  }

  return { isValid, isDirty, firstInvalidKey, touchAll, reset }
}
