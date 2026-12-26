import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import ErrorBoundary from './ErrorBoundary.vue'

/** Mientras `broken` sea verdadero, el componente falla al renderizar. */
const broken = ref(true)

const FragileChild = defineComponent({
  name: 'FragileChild',
  render() {
    if (broken.value) throw new Error('Se rompió el render')
    return h('p', { class: 'content' }, 'Todo en orden')
  },
})

let consoleError: MockInstance

beforeEach(() => {
  broken.value = true
  // El boundary registra el error en consola a propósito; en el test es ruido.
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('ErrorBoundary', () => {
  it('muestra el contenido cuando nada falla', () => {
    broken.value = false

    const wrapper = mount(ErrorBoundary, { slots: { default: () => h(FragileChild) } })

    expect(wrapper.find('.content').exists()).toBe(true)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('si un hijo falla, contiene el error y muestra el fallback con su mensaje', async () => {
    const onError = vi.fn()

    const wrapper = mount(ErrorBoundary, {
      slots: { default: () => h(FragileChild) },
      global: { config: { errorHandler: onError } },
    })
    await nextTick()

    expect(wrapper.get('[role="alert"]').text()).toContain('Se rompió el render')
    expect(onError).not.toHaveBeenCalled() // el error no llegó al handler global
    expect(consoleError).toHaveBeenCalled()
  })

  it('«Reintentar» vuelve a intentar renderizar el contenido', async () => {
    const wrapper = mount(ErrorBoundary, { slots: { default: () => h(FragileChild) } })
    await nextTick()
    expect(wrapper.find('.content').exists()).toBe(false)

    broken.value = false
    await wrapper.get('button').trigger('click')

    expect(wrapper.find('.content').exists()).toBe(true)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('cuando cambia `resetKey` (por ejemplo, la ruta) se limpia solo', async () => {
    const wrapper = mount(ErrorBoundary, {
      props: { resetKey: 'a' },
      slots: { default: () => h(FragileChild) },
    })
    await nextTick()
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)

    broken.value = false
    await wrapper.setProps({ resetKey: 'b' })

    expect(wrapper.find('.content').exists()).toBe(true)
  })

  it('permite un fallback propio que recibe el error y la función reset', async () => {
    const wrapper = mount(ErrorBoundary, {
      slots: {
        default: () => h(FragileChild),
        fallback: (props: { error: Error; reset: () => void }) =>
          h('button', { class: 'custom', onClick: props.reset }, `Falló: ${props.error.message}`),
      },
    })
    await nextTick()
    expect(wrapper.get('.custom').text()).toBe('Falló: Se rompió el render')

    broken.value = false
    await wrapper.get('.custom').trigger('click')

    expect(wrapper.find('.content').exists()).toBe(true)
  })
})
