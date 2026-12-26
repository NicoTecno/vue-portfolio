import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import LifecycleProbe from './LifecycleProbe.vue'

describe('LifecycleProbe', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function mountProbe() {
    const logs: string[] = []
    const wrapper = mount(LifecycleProbe, {
      props: { label: 'test', onLog: (message: string) => logs.push(message) },
    })
    return { wrapper, logs }
  }

  it('dispara los hooks de montaje en orden y resuelve el template ref', () => {
    const { logs } = mountProbe()

    expect(logs).toHaveLength(2)
    expect(logs[0]).toMatch(/^onBeforeMount/)
    expect(logs[1]).toMatch(/^onMounted/)
    expect(logs[1]).toContain('resuelto')
  })

  it('dispara onBeforeUpdate y onUpdated cuando cambia el estado', async () => {
    const { wrapper, logs } = mountProbe()

    await wrapper.get('input').setValue('hola')

    expect(logs.slice(2)).toEqual(['onBeforeUpdate', 'onUpdated'])
  })

  it('abre un interval al montar y lo limpia al desmontar', () => {
    const { wrapper, logs } = mountProbe()
    expect(vi.getTimerCount()).toBe(1)

    wrapper.unmount()

    expect(vi.getTimerCount()).toBe(0)
    expect(logs.at(-2)).toBe('onBeforeUnmount')
    expect(logs.at(-1)).toMatch(/^onUnmounted/)
  })

  it('el interval hace avanzar el estado reactivo', async () => {
    const { wrapper } = mountProbe()

    await vi.advanceTimersByTimeAsync(3000)

    expect(wrapper.get('[data-test="ticks"]').text()).toBe('3')
  })
})
