import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { eventually, requireElement } from '@/testing/dom'
import BaseModal from './BaseModal.vue'

interface ModalProps {
  open?: boolean
  closeLabel?: string
  'onUpdate:open'?: (value: boolean) => void
}

function mountModal(props: ModalProps = {}) {
  return mount(BaseModal, {
    props: { open: true, title: 'Editar tarjeta', ...props },
    slots: {
      default: () => [
        h('input', { 'data-autofocus': '' }),
        h('button', { id: 'last-button', type: 'button' }, 'Último'),
      ],
    },
    attachTo: document.body,
  })
}

let wrapper: ReturnType<typeof mountModal> | undefined

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
})

// El modal se teletransporta a <body>: se lo busca ahí, no dentro del wrapper.
const dialog = () => document.body.querySelector<HTMLElement>('[role="dialog"]')
const closeButton = () =>
  requireElement<HTMLButtonElement>(document.body, 'button[aria-label="Cerrar"]')
const press = (target: Element, init: KeyboardEventInit) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }))

describe('BaseModal · estructura y accesibilidad', () => {
  it('cerrado no renderiza nada', () => {
    wrapper = mountModal({ open: false })

    expect(dialog()).toBeNull()
  })

  it('abierto es un diálogo modal cuyo nombre accesible es su título', () => {
    wrapper = mountModal()

    const element = dialog()
    const titleId = element?.getAttribute('aria-labelledby') ?? ''

    expect(element?.getAttribute('aria-modal')).toBe('true')
    expect(document.getElementById(titleId)?.textContent).toBe('Editar tarjeta')
  })

  it('la etiqueta del botón de cerrar es configurable', () => {
    wrapper = mountModal({ closeLabel: 'Cerrar editor' })

    expect(document.body.querySelector('button[aria-label="Cerrar editor"]')).not.toBeNull()
  })
})

describe('BaseModal · pedir el cierre', () => {
  it('Escape pide el cierre', () => {
    const onUpdate = vi.fn()
    wrapper = mountModal({ 'onUpdate:open': onUpdate })

    press(requireElement(document.body, '[role="dialog"]'), { key: 'Escape' })

    expect(onUpdate).toHaveBeenCalledWith(false)
  })

  it('el botón ✕ pide el cierre', () => {
    const onUpdate = vi.fn()
    wrapper = mountModal({ 'onUpdate:open': onUpdate })

    closeButton().click()

    expect(onUpdate).toHaveBeenCalledWith(false)
  })

  it('hacer clic en el fondo pide el cierre; hacerlo dentro del diálogo, no', () => {
    const onUpdate = vi.fn()
    wrapper = mountModal({ 'onUpdate:open': onUpdate })

    requireElement(document.body, '[role="dialog"]').dispatchEvent(
      new MouseEvent('mousedown', { bubbles: true }),
    )
    expect(onUpdate).not.toHaveBeenCalled()

    requireElement(document.body, '.modal-backdrop').dispatchEvent(
      new MouseEvent('mousedown', { bubbles: true }),
    )
    expect(onUpdate).toHaveBeenCalledWith(false)
  })

  it('quien lo usa decide: si no acepta el cierre, el diálogo sigue abierto', () => {
    wrapper = mountModal({ 'onUpdate:open': () => {} }) // el padre ignora el pedido

    press(requireElement(document.body, '[role="dialog"]'), { key: 'Escape' })

    expect(dialog()).not.toBeNull()
  })

  it('si el padre lo acepta, el diálogo desaparece', async () => {
    wrapper = mountModal()

    await wrapper.setProps({ open: false })

    expect(dialog()).toBeNull()
  })
})

describe('BaseModal · scroll del fondo', () => {
  it('lo bloquea mientras está abierto y lo restaura al cerrar', async () => {
    wrapper = mountModal()
    expect(document.body.style.overflow).toBe('hidden')

    await wrapper.setProps({ open: false })

    expect(document.body.style.overflow).toBe('')
  })

  it('también lo restaura si el componente se destruye con el modal abierto', () => {
    wrapper = mountModal()

    wrapper.unmount()
    wrapper = undefined

    expect(document.body.style.overflow).toBe('')
  })
})

describe('BaseModal · foco', () => {
  it('al abrir enfoca el campo marcado con data-autofocus y al cerrar devuelve el foco a quien lo tenía', async () => {
    const trigger = document.createElement('button')
    document.body.append(trigger)
    trigger.focus()
    wrapper = mountModal({ open: false })

    await wrapper.setProps({ open: true })
    await eventually(() =>
      expect(document.activeElement).toBe(requireElement(document.body, 'input[data-autofocus]')),
    )

    await wrapper.setProps({ open: false })
    await eventually(() => expect(document.activeElement).toBe(trigger))
  })

  it('Tab en el último elemento vuelve al primero, y Mayús+Tab en el primero va al último', async () => {
    wrapper = mountModal()
    await eventually(() =>
      expect(document.activeElement).toBe(requireElement(document.body, 'input[data-autofocus]')),
    )
    const first = closeButton()
    const last = requireElement<HTMLButtonElement>(document.body, '#last-button')

    last.focus()
    press(last, { key: 'Tab' })
    expect(document.activeElement).toBe(first)

    press(first, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(last)
  })
})
