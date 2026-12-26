import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import HomeView from './HomeView.vue'
import { registry } from './registry'
import { router } from './router'

async function mountHome() {
  await router.push('/')
  await router.isReady()
  return mount(HomeView, { global: { plugins: [router] } })
}

describe('HomeView', () => {
  it('muestra una tarjeta por concepto', async () => {
    const wrapper = await mountHome()

    expect(wrapper.findAll('li')).toHaveLength(registry.length)
  })

  it('filtra por texto (título, resumen o APIs)', async () => {
    const wrapper = await mountHome()

    await wrapper.get('input[type="search"]').setValue('pinia')

    const visible = wrapper.findAll('li').length
    expect(visible).toBeGreaterThan(0)
    expect(visible).toBeLessThan(registry.length)
  })

  it('muestra un mensaje cuando nada coincide', async () => {
    const wrapper = await mountHome()

    await wrapper.get('input[type="search"]').setValue('zzzz-no-existe')

    expect(wrapper.findAll('li')).toHaveLength(0)
    expect(wrapper.text()).toContain('Ningún concepto coincide')
  })

  it('filtra por nivel con botones accesibles (aria-pressed)', async () => {
    const wrapper = await mountHome()
    const advanced = registry.filter((entry) => entry.meta.level === 'avanzado').length
    const button = wrapper.findAll('button').find((candidate) => candidate.text() === 'avanzado')

    await button?.trigger('click')

    expect(button?.attributes('aria-pressed')).toBe('true')
    expect(wrapper.findAll('li')).toHaveLength(advanced)
  })
})
