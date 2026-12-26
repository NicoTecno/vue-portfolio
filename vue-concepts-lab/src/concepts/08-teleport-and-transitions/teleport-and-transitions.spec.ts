import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import ModalDialog from './ModalDialog.vue'
import { shuffle } from './shuffle'

let current: { unmount: () => void } | undefined

afterEach(() => {
  current?.unmount()
  current = undefined
})

function mountModal(open: boolean) {
  const wrapper = mount(ModalDialog, {
    props: {
      title: 'Confirmar',
      modelValue: open,
      // Patrón estándar para testear v-model: el "padre" devuelve el valor emitido como prop.
      // El `: void` explícito evita una referencia circular de tipos con `wrapper`.
      'onUpdate:modelValue': (value: boolean): void => {
        void wrapper.setProps({ modelValue: value })
      },
    },
    slots: { default: () => h('p', { class: 'body' }, 'Contenido') },
    attachTo: document.body,
  })
  current = wrapper
  return wrapper
}

// El contenido está teleportado: se consulta en `document.body`, no en `wrapper`.
const queryDialog = () => document.body.querySelector<HTMLElement>('[role="dialog"]')

describe('ModalDialog (Teleport)', () => {
  it('no renderiza nada mientras está cerrado', () => {
    mountModal(false)

    expect(queryDialog()).toBeNull()
  })

  it('renderiza el diálogo en <body>, fuera del árbol del wrapper', () => {
    const wrapper = mountModal(true)

    const dialog = queryDialog()
    expect(dialog).not.toBeNull()
    expect(dialog?.getAttribute('aria-label')).toBe('Confirmar')
    expect(wrapper.element.contains(dialog)).toBe(false)
  })

  it('se cierra con Escape', async () => {
    const wrapper = mountModal(true)

    queryDialog()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextTick()

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
    expect(queryDialog()).toBeNull()
  })

  it('se cierra al hacer clic en el fondo pero no dentro del diálogo', async () => {
    const wrapper = mountModal(true)

    queryDialog()?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    queryDialog()?.parentElement?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
  })

  it('enfoca el diálogo al abrir y devuelve el foco al disparador al cerrar', async () => {
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()

    const wrapper = mountModal(false)
    await wrapper.setProps({ modelValue: true })
    await nextTick()
    expect(document.activeElement).toBe(queryDialog())

    await wrapper.setProps({ modelValue: false })
    expect(document.activeElement).toBe(trigger)

    trigger.remove()
  })
})

describe('shuffle', () => {
  it('devuelve una permutación sin mutar la entrada', () => {
    const input = [1, 2, 3, 4, 5]

    const output = shuffle(input)

    expect(input).toEqual([1, 2, 3, 4, 5])
    expect([...output].sort()).toEqual([1, 2, 3, 4, 5])
  })

  it('es determinista con un generador inyectado', () => {
    const alwaysZero = () => 0

    expect(shuffle([1, 2, 3], alwaysZero)).toEqual([2, 3, 1])
  })
})
