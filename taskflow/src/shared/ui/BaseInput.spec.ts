import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import BaseInput from './BaseInput.vue'

interface InputProps {
  modelValue?: string
  error?: string
  hint?: string
  multiline?: boolean
  hideLabel?: boolean
}

function mountInput(props: InputProps = {}, attrs: Record<string, string> = {}) {
  return mount(BaseInput, {
    props: { label: 'Email', modelValue: '', ...props },
    attrs,
    attachTo: document.body,
  })
}

describe('BaseInput', () => {
  it('asocia la etiqueta con el control (for / id)', () => {
    const wrapper = mountInput()

    const id = wrapper.get('input').attributes('id')

    expect(id).toBeTruthy()
    expect(wrapper.get('label').attributes('for')).toBe(id)
    expect(wrapper.get('label').text()).toBe('Email')
  })

  it('muestra el valor recibido y emite update:modelValue al escribir (v-model)', async () => {
    const wrapper = mountInput({ modelValue: 'hola' })
    const input = wrapper.get<HTMLInputElement>('input')
    expect(input.element.value).toBe('hola')

    await input.setValue('ada@taskflow.dev')

    expect(wrapper.emitted('update:modelValue')).toEqual([['ada@taskflow.dev']])
  })

  it('con error: marca aria-invalid, enlaza el mensaje con el control y lo anuncia', () => {
    const wrapper = mountInput({ error: 'Email inválido', hint: 'Usá tu email de trabajo' })

    const control = wrapper.get('input')
    const alert = wrapper.get('[role="alert"]')

    expect(control.attributes('aria-invalid')).toBe('true')
    expect(control.attributes('aria-describedby')).toBe(alert.attributes('id'))
    expect(alert.text()).toBe('Email inválido')
    expect(wrapper.find('.field__hint').exists()).toBe(false) // con error, la ayuda se oculta
  })

  it('sin error muestra la ayuda y la enlaza con el control', () => {
    const wrapper = mountInput({ hint: 'Usá tu email de trabajo' })

    const control = wrapper.get('input')
    const hint = wrapper.get('.field__hint')

    expect(control.attributes('aria-describedby')).toBe(hint.attributes('id'))
    expect(control.attributes('aria-invalid')).toBeUndefined()
  })

  it('multiline usa un textarea', () => {
    const wrapper = mountInput({ multiline: true })

    expect(wrapper.find('textarea').exists()).toBe(true)
    expect(wrapper.find('input').exists()).toBe(false)
  })

  it('los atributos nativos van al control, no al contenedor', () => {
    const wrapper = mountInput({}, { placeholder: 'tu@mail.com', maxlength: '40' })

    expect(wrapper.get('input').attributes('placeholder')).toBe('tu@mail.com')
    expect(wrapper.get('input').attributes('maxlength')).toBe('40')
    expect(wrapper.attributes('placeholder')).toBeUndefined()
  })

  it('hideLabel oculta la etiqueta a la vista pero la deja para los lectores de pantalla', () => {
    const wrapper = mountInput({ hideLabel: true })

    expect(wrapper.get('label').classes()).toContain('visually-hidden')
  })

  it('expone focus() para que un formulario pueda enfocar el primer campo inválido', () => {
    const wrapper = mountInput()

    wrapper.vm.focus()

    expect(document.activeElement).toBe(wrapper.get('input').element)
  })
})
