import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import TextField from './TextField.vue'
import { useField, useForm } from './useForm'
import { emailFormat, minLength, mustBeTrue, required, runValidators, sameAs } from './validators'

describe('validators', () => {
  it('required rechaza vacío y solo espacios', () => {
    expect(required()('')).toBeDefined()
    expect(required()('   ')).toBeDefined()
    expect(required()('ok')).toBeUndefined()
  })

  it('minLength usa un mensaje por defecto con el mínimo', () => {
    expect(minLength(3)('ab')).toBe('Mínimo 3 caracteres')
    expect(minLength(3)('abc')).toBeUndefined()
  })

  it('emailFormat valida la forma básica', () => {
    expect(emailFormat()('nico@mail.com')).toBeUndefined()
    expect(emailFormat()('nico@mail')).toBeDefined()
    expect(emailFormat()('nico mail.com')).toBeDefined()
  })

  it('sameAs compara contra un valor actual (getter)', () => {
    let other = 'abc'
    const validate = sameAs(() => other)

    expect(validate('abc')).toBeUndefined()
    other = 'xyz'
    expect(validate('abc')).toBeDefined()
  })

  it('mustBeTrue exige true', () => {
    expect(mustBeTrue()(false)).toBeDefined()
    expect(mustBeTrue()(true)).toBeUndefined()
  })

  it('runValidators devuelve el PRIMER error', () => {
    const message = runValidators('', [required('vacío'), minLength(3, 'corto')])

    expect(message).toBe('vacío')
  })
})

describe('useField', () => {
  it('calcula el error pero lo oculta hasta que el campo fue tocado', () => {
    const field = useField('', [required('obligatorio')])

    expect(field.error).toBe('obligatorio')
    expect(field.visibleError).toBeUndefined()

    field.blur()

    expect(field.visibleError).toBe('obligatorio')
  })

  it('reacciona al valor y marca dirty', () => {
    const field = useField('', [minLength(3, 'corto')])
    expect(field.dirty).toBe(false)

    field.value = 'ab'
    expect(field.error).toBe('corto')
    expect(field.dirty).toBe(true)

    field.value = 'abc'
    expect(field.error).toBeUndefined()
  })

  it('reset vuelve al valor inicial y destoca el campo', () => {
    const field = useField('inicial', [required()])
    field.value = 'cambiado'
    field.blur()

    field.reset()

    expect(field.value).toBe('inicial')
    expect(field.touched).toBe(false)
  })
})

describe('useForm', () => {
  function build() {
    const fields = {
      name: useField('', [required()]),
      email: useField('', [required(), emailFormat()]),
    }
    return { fields, form: useForm(fields) }
  }

  it('isValid depende de todos los campos', () => {
    const { fields, form } = build()
    expect(form.isValid.value).toBe(false)

    fields.name.value = 'Nico'
    fields.email.value = 'nico@mail.com'

    expect(form.isValid.value).toBe(true)
  })

  it('touchAll muestra todos los errores y firstInvalidKey apunta al primero', () => {
    const { fields, form } = build()
    fields.name.value = 'Nico'

    form.touchAll()

    expect(fields.email.visibleError).toBeDefined()
    expect(form.firstInvalidKey.value).toBe('email')
  })

  it('reset reinicia todos los campos', () => {
    const { fields, form } = build()
    fields.name.value = 'Nico'
    form.touchAll()

    form.reset()

    expect(fields.name.value).toBe('')
    expect(fields.name.touched).toBe(false)
  })
})

describe('TextField', () => {
  function mountField(props: { error?: string } = {}) {
    return mount(TextField, {
      props: { label: 'Email', modelValue: '', ...props },
      attachTo: document.body,
    })
  }

  it('enlaza label e input mediante id', () => {
    const wrapper = mountField()

    expect(wrapper.get('label').attributes('for')).toBe(wrapper.get('input').attributes('id'))
    wrapper.unmount()
  })

  it('muestra el error accesible y lo enlaza con aria-describedby', () => {
    const wrapper = mountField({ error: 'Email inválido' })
    const input = wrapper.get('input')
    const alert = wrapper.get('[role="alert"]')

    expect(alert.text()).toBe('Email inválido')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-describedby')).toBe(alert.attributes('id'))
    wrapper.unmount()
  })

  it('sin error no agrega atributos aria de error', () => {
    const wrapper = mountField()

    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.get('input').attributes('aria-invalid')).toBeUndefined()
    wrapper.unmount()
  })

  it('emite update:modelValue al escribir y aplica el modificador .trim', async () => {
    const wrapper = mount(TextField, {
      props: { label: 'Nombre', modelValue: '', modelModifiers: { trim: true } },
    })

    await wrapper.get('input').setValue('  Nico  ')

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['Nico'])
  })

  it('expone focus() mediante defineExpose', async () => {
    const wrapper = mountField()

    wrapper.vm.focus()
    await nextTick()

    expect(document.activeElement).toBe(wrapper.get('input').element)
    wrapper.unmount()
  })
})
