import { describe, expect, it } from 'vitest'
import { emailFormat, required } from '../utils/validators'
import { useField, useForm } from './useForm'

describe('useField', () => {
  it('arranca limpio: sin cambios, sin tocar y sin error', () => {
    const name = useField('Ada', [required()])

    expect(name.value).toBe('Ada')
    expect(name.dirty).toBe(false)
    expect(name.touched).toBe(false)
    expect(name.error).toBeUndefined()
  })

  it('valida en vivo, pero solo muestra el error cuando la persona ya pasó por el campo', () => {
    const email = useField('', [required('Falta el email'), emailFormat('Email inválido')])

    expect(email.error).toBe('Falta el email')
    expect(email.visibleError).toBeUndefined()

    email.blur()
    expect(email.visibleError).toBe('Falta el email')

    email.value = 'ada'
    expect(email.visibleError).toBe('Email inválido') // manda el primer validador que falla

    email.value = 'ada@taskflow.dev'
    expect(email.error).toBeUndefined()
    expect(email.visibleError).toBeUndefined()
  })

  it('«dirty» compara contra el valor inicial: volver al original lo apaga', () => {
    const name = useField('Ada')

    name.value = 'Grace'
    expect(name.dirty).toBe(true)

    name.value = 'Ada'
    expect(name.dirty).toBe(false)
  })

  it('reset vuelve al valor inicial y limpia «tocado»', () => {
    const name = useField('Ada', [required('Falta el nombre')])
    name.value = ''
    name.blur()

    name.reset()

    expect(name.value).toBe('Ada')
    expect(name.touched).toBe(false)
    expect(name.dirty).toBe(false)
  })

  it('reset con un valor nuevo redefine cuál es el valor inicial', () => {
    const name = useField('Ada')
    name.value = 'Grace'

    name.reset('Alan')
    expect(name.value).toBe('Alan')
    expect(name.dirty).toBe(false)

    name.value = 'Edsger'
    expect(name.dirty).toBe(true)

    name.reset()
    expect(name.value).toBe('Alan')
  })
})

describe('useForm', () => {
  function build() {
    const name = useField('', [required('Falta el nombre')])
    const email = useField('', [emailFormat('Email inválido')])
    return { name, email, form: useForm({ name, email }) }
  }

  it('es válido solo si todos los campos lo son, e indica cuál es el primero inválido', () => {
    const { name, email, form } = build()
    expect(form.isValid.value).toBe(false)
    expect(form.firstInvalidKey.value).toBe('name')

    name.value = 'Ada'
    expect(form.firstInvalidKey.value).toBe('email')

    email.value = 'ada@taskflow.dev'
    expect(form.isValid.value).toBe(true)
    expect(form.firstInvalidKey.value).toBeNull()
  })

  it('touchAll hace visibles los errores de todos los campos', () => {
    const { name, email, form } = build()
    expect(name.visibleError).toBeUndefined()

    form.touchAll()

    expect(name.visibleError).toBe('Falta el nombre')
    expect(email.visibleError).toBe('Email inválido')
  })

  it('isDirty es verdadero si algún campo cambió', () => {
    const { name, form } = build()
    expect(form.isDirty.value).toBe(false)

    name.value = 'Ada'
    expect(form.isDirty.value).toBe(true)
  })

  it('reset limpia valores y estado de todos los campos', () => {
    const { name, email, form } = build()
    name.value = 'Ada'
    email.value = 'ada@taskflow.dev'
    form.touchAll()

    form.reset()

    expect(name.value).toBe('')
    expect(email.value).toBe('')
    expect(name.touched).toBe(false)
    expect(form.isDirty.value).toBe(false)
  })
})
