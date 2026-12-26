import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import CollapsiblePanel from './CollapsiblePanel.vue'
import QuantityStepper from './QuantityStepper.vue'

function mountStepper(initial: number, extra: { wrap?: boolean; min?: number; max?: number } = {}) {
  const wrapper = mount(QuantityStepper, {
    props: {
      label: 'Cantidad',
      modelValue: initial,
      min: extra.min ?? 0,
      max: extra.max ?? 3,
      modelModifiers: extra.wrap ? { wrap: true } : {},
      // Patrón estándar para testear v-model: el "padre" devuelve el valor emitido como prop.
      // El `: void` explícito evita una referencia circular de tipos con `wrapper`.
      'onUpdate:modelValue': (value: number): void => {
        void wrapper.setProps({ modelValue: value })
      },
    },
  })
  return wrapper
}

describe('QuantityStepper', () => {
  it('emite update:modelValue al sumar y restar', async () => {
    const wrapper = mountStepper(1)

    await wrapper.get('[data-test="inc"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([2])
    expect(wrapper.get('[data-test="value"]').text()).toBe('2')

    await wrapper.get('[data-test="dec"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[1]).toEqual([1])
  })

  it('respeta el tope y avisa con el evento limit', async () => {
    const wrapper = mountStepper(3)

    await wrapper.get('[data-test="inc"]').trigger('click')

    expect(wrapper.emitted('limit')?.[0]).toEqual(['max'])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.get('[data-test="value"]').text()).toBe('3')
  })

  it('con el modificador .wrap da la vuelta en vez de frenar', async () => {
    const wrapper = mountStepper(3, { wrap: true })

    await wrapper.get('[data-test="inc"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([0])
    expect(wrapper.emitted('limit')).toBeUndefined()
  })

  it('usa los defaults de las props desestructuradas', async () => {
    const wrapper = mount(QuantityStepper, {
      props: {
        label: 'Sin límites explícitos',
        modelValue: 98,
        'onUpdate:modelValue': (value: number): void => {
          void wrapper.setProps({ modelValue: value })
        },
      },
    })

    await wrapper.get('[data-test="inc"]').trigger('click')
    await wrapper.get('[data-test="inc"]').trigger('click')

    // max por defecto = 99: el segundo clic ya no cambia nada.
    expect(wrapper.get('[data-test="value"]').text()).toBe('99')
  })
})

describe('CollapsiblePanel', () => {
  it('alterna el modelo con nombre y sincroniza aria-expanded', async () => {
    const wrapper = mount(CollapsiblePanel, {
      props: {
        title: 'Detalles',
        open: false,
        'onUpdate:open': (value: boolean): void => {
          void wrapper.setProps({ open: value })
        },
      },
      slots: { default: 'Contenido' },
    })
    const trigger = wrapper.get('button')
    expect(trigger.attributes('aria-expanded')).toBe('false')

    await trigger.trigger('click')

    expect(wrapper.emitted('update:open')?.[0]).toEqual([true])
    expect(trigger.attributes('aria-expanded')).toBe('true')
  })
})
