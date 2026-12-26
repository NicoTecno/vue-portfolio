import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick, ref, withDirectives } from 'vue'
import { withSetup } from '@/testing/withSetup'
import { vClickOutside, vFocus, vLongPress } from './directives'
import { createI18n, useI18n } from './i18n'
import { messages } from './messages'

const pointerdown = () => new Event('pointerdown', { bubbles: true })

describe('v-focus', () => {
  it('enfoca el elemento al montar', () => {
    const wrapper = mount(
      { render: () => withDirectives(h('input'), [[vFocus]]) },
      { attachTo: document.body },
    )

    expect(document.activeElement).toBe(wrapper.element)
    wrapper.unmount()
  })

  it('no enfoca cuando el valor es false', () => {
    const wrapper = mount(
      { render: () => withDirectives(h('input'), [[vFocus, false]]) },
      { attachTo: document.body },
    )

    expect(document.activeElement).not.toBe(wrapper.element)
    wrapper.unmount()
  })
})

describe('v-click-outside', () => {
  it('llama al handler solo con clics fuera y deja de escuchar al desmontar', () => {
    const handler = vi.fn()
    const wrapper = mount(
      {
        render: () => withDirectives(h('div', [h('button', 'dentro')]), [[vClickOutside, handler]]),
      },
      { attachTo: document.body },
    )

    wrapper.get('button').element.dispatchEvent(pointerdown())
    expect(handler).not.toHaveBeenCalled()

    document.body.dispatchEvent(pointerdown())
    expect(handler).toHaveBeenCalledTimes(1)

    wrapper.unmount()
    document.body.dispatchEvent(pointerdown())
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('usa siempre el último handler recibido (hook updated)', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const current = ref(first)
    const wrapper = mount(
      { render: () => withDirectives(h('div'), [[vClickOutside, current.value]]) },
      { attachTo: document.body },
    )

    current.value = second
    await nextTick()
    document.body.dispatchEvent(pointerdown())

    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
})

describe('v-long-press', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function mountButton(handler: () => void) {
    return mount({
      render: () => withDirectives(h('button'), [[vLongPress, { handler, delay: 500 }]]),
    })
  }

  it('dispara el handler al completar el tiempo de presión', async () => {
    const handler = vi.fn()
    const wrapper = mountButton(handler)

    await wrapper.trigger('pointerdown')
    vi.advanceTimersByTime(499)
    expect(handler).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('soltar antes de tiempo cancela la acción', async () => {
    const handler = vi.fn()
    const wrapper = mountButton(handler)

    await wrapper.trigger('pointerdown')
    vi.advanceTimersByTime(300)
    await wrapper.trigger('pointerup')
    vi.advanceTimersByTime(1000)

    expect(handler).not.toHaveBeenCalled()
  })

  it('limpia el timer pendiente al desmontar', async () => {
    const wrapper = mountButton(vi.fn())

    await wrapper.trigger('pointerdown')
    expect(vi.getTimerCount()).toBe(1)

    wrapper.unmount()

    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('plugin de i18n', () => {
  const makeI18n = () => createI18n({ locale: 'es', fallbackLocale: 'es', messages })

  it('traduce con parámetros, usa el fallback y devuelve la clave si no existe', () => {
    const i18n = createI18n({
      locale: 'en',
      fallbackLocale: 'es',
      messages: { es: { onlySpanish: 'solo en español', hi: 'Hola {name}' }, en: {} },
    })

    expect(i18n.t('onlySpanish')).toBe('solo en español')
    expect(i18n.t('hi', { name: 'Ana' })).toBe('Hola Ana')
    expect(i18n.t('hi')).toBe('Hola {name}')
    expect(i18n.t('missing.key')).toBe('missing.key')
  })

  it('al instalarse expone useI18n() y la propiedad global $t', () => {
    const i18n = makeI18n()
    const { result, app } = withSetup(
      () => useI18n(),
      (instance) => instance.use(i18n),
    )

    expect(result.t('greeting', { name: 'Ana' })).toBe('Hola, Ana')
    expect(app.config.globalProperties.$t('greeting', { name: 'Ana' })).toBe('Hola, Ana')
    app.unmount()
  })

  it('cambiar el locale es reactivo', () => {
    const i18n = makeI18n()

    i18n.locale.value = 'en'

    expect(i18n.t('greeting', { name: 'Ana' })).toBe('Hello, Ana')
  })

  it('useI18n() sin plugin instalado lanza un error accionable', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(() => withSetup(() => useI18n())).toThrow('app.use')
  })

  it('app.use() acepta el objeto devuelto por createI18n', () => {
    const app = createApp({ render: () => h('div') })

    expect(() => app.use(makeI18n())).not.toThrow()
  })
})
