import { createApp, h, nextTick, ref, withDirectives, type App, type VNode } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { requireElement } from '@/testing/dom'
import { vClickOutside } from './index'

const mounted: App[] = []

/** Monta un árbol real dentro del documento: los eventos de `document` lo necesitan. */
function mountTree(render: () => VNode) {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({ render })
  app.mount(host)
  mounted.push(app)
  return { host, app }
}

afterEach(() => {
  // Desmontar dispara `unmounted` en las directivas, que quitan sus listeners de `document`.
  for (const app of mounted.splice(0)) app.unmount()
})

const pointerDown = (target: Element) =>
  target.dispatchEvent(new Event('pointerdown', { bubbles: true }))

describe('v-click-outside', () => {
  function mountPanel(handler: (event: PointerEvent) => void) {
    return mountTree(() =>
      h('div', [
        withDirectives(h('section', [h('button', { id: 'inside' })]), [[vClickOutside, handler]]),
        h('button', { id: 'outside' }),
      ]),
    )
  }

  it('avisa cuando se presiona fuera del elemento', () => {
    const handler = vi.fn()
    const { host } = mountPanel(handler)

    pointerDown(requireElement(host, '#outside'))

    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('no avisa cuando se presiona adentro', () => {
    const handler = vi.fn()
    const { host } = mountPanel(handler)

    pointerDown(requireElement(host, '#inside'))

    expect(handler).not.toHaveBeenCalled()
  })

  it('deja de escuchar cuando el elemento se desmonta', () => {
    const handler = vi.fn()
    const { host, app } = mountPanel(handler)
    const outside = requireElement(host, '#outside')

    app.unmount()
    document.body.append(outside) // el botón sigue existiendo: lo que no debe existir es el listener
    pointerDown(outside)

    expect(handler).not.toHaveBeenCalled()
  })

  it('usa siempre el handler más reciente (el padre puede pasar una función nueva en cada render)', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const current = ref<(event: PointerEvent) => void>(first)
    const { host } = mountTree(() =>
      h('div', [
        withDirectives(h('section'), [[vClickOutside, current.value]]),
        h('button', { id: 'outside' }),
      ]),
    )

    current.value = second
    await nextTick()
    pointerDown(requireElement(host, '#outside'))

    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
  })
})
