import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, Suspense } from 'vue'
import ErrorBoundary from './ErrorBoundary.vue'
import { fetchUser } from './fakeApi'
import UserCard from './UserCard.vue'

describe('fetchUser (API simulada)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('resuelve el usuario después de la latencia', async () => {
    const request = fetchUser(1, { latencyMs: 100 })

    await vi.advanceTimersByTimeAsync(100)

    await expect(request).resolves.toMatchObject({ id: 1, name: 'Ada Lovelace' })
  })

  it('rechaza si se fuerza el error o el usuario no existe', async () => {
    // `.catch` apenas se crea cada promesa: así nunca queda un rechazo sin manejar mientras avanza el reloj.
    const forced = fetchUser(1, { latencyMs: 10, fail: true }).catch((error: unknown) => error)
    const missing = fetchUser(999, { latencyMs: 10 }).catch((error: unknown) => error)

    await vi.advanceTimersByTimeAsync(10)

    expect(await forced).toMatchObject({ message: expect.stringContaining('error simulado') })
    expect(await missing).toMatchObject({ message: expect.stringContaining('no existe') })
  })
})

describe('UserCard dentro de Suspense', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('muestra el fallback mientras carga y el contenido al resolver', async () => {
    const wrapper = mount({
      render: () =>
        h('div', [
          h(Suspense, null, {
            default: () => h(UserCard, { id: 2 }),
            fallback: () => h('p', 'cargando'),
          }),
        ]),
    })
    expect(wrapper.text()).toBe('cargando')

    await vi.advanceTimersByTimeAsync(700)
    await nextTick()

    expect(wrapper.text()).toContain('Grace Hopper')
    expect(wrapper.text()).not.toContain('cargando')
  })
})

describe('ErrorBoundary', () => {
  it('captura el error de un hijo y muestra el fallback por defecto', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const Bomb = defineComponent({
      setup() {
        throw new Error('boom')
      },
    })

    const wrapper = mount(ErrorBoundary, { slots: { default: () => h(Bomb) } })
    await nextTick()

    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('boom')
  })

  it('reset() vuelve a renderizar el contenido original', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    let shouldThrow = true
    const Flaky = defineComponent({
      setup() {
        if (shouldThrow) throw new Error('boom')
        return () => h('p', 'todo ok')
      },
    })
    const wrapper = mount(ErrorBoundary, { slots: { default: () => h(Flaky) } })
    await nextTick()

    shouldThrow = false
    await wrapper.get('button').trigger('click')

    expect(wrapper.text()).toBe('todo ok')
  })

  it('pasa error y reset al slot fallback personalizado', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const Bomb = defineComponent({
      setup() {
        throw new Error('boom')
      },
    })

    const wrapper = mount(ErrorBoundary, {
      slots: {
        default: () => h(Bomb),
        fallback: (slotProps: { error: Error; reset: () => void }) =>
          h('p', { class: 'custom' }, `Falló: ${slotProps.error.message}`),
      },
    })
    await nextTick()

    expect(wrapper.get('.custom').text()).toBe('Falló: boom')
  })
})
