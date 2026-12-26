import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import AppTab from './AppTab.vue'
import AppTabPanel from './AppTabPanel.vue'
import AppTabs from './AppTabs.vue'
import ScopeBadge from './ScopeBadge.vue'
import ScopeProvider from './ScopeProvider.vue'

let current: VueWrapper | undefined

afterEach(() => {
  current?.unmount()
  current = undefined
})

function mountTabs(initial = 'a') {
  const active = ref(initial)

  // Harness con render function: no depende del compilador de templates en runtime.
  const Harness = defineComponent({
    setup() {
      return () =>
        h(
          AppTabs,
          {
            modelValue: active.value,
            'onUpdate:modelValue': (value: string) => {
              active.value = value
            },
          },
          {
            tabs: () => [h(AppTab, { id: 'a' }, () => 'A'), h(AppTab, { id: 'b' }, () => 'B')],
            default: () => [
              h(AppTabPanel, { id: 'a' }, () => 'Panel A'),
              h(AppTabPanel, { id: 'b' }, () => 'Panel B'),
            ],
          },
        )
    },
  })

  current = mount(Harness, { attachTo: document.body })
  return { wrapper: current, active }
}

describe('Tabs (provide / inject)', () => {
  it('muestra solo el panel activo y marca aria-selected', () => {
    const { wrapper } = mountTabs('a')
    const [tabA, tabB] = wrapper.findAll('[role="tab"]')
    const [panelA, panelB] = wrapper.findAll('[role="tabpanel"]')

    expect(tabA!.attributes('aria-selected')).toBe('true')
    expect(tabB!.attributes('aria-selected')).toBe('false')
    expect(panelA!.isVisible()).toBe(true)
    expect(panelB!.isVisible()).toBe(false)
  })

  it('al hacer clic cambia la selección y sincroniza el v-model del padre', async () => {
    const { wrapper, active } = mountTabs('a')
    const [, tabB] = wrapper.findAll('[role="tab"]')

    await tabB!.trigger('click')

    expect(active.value).toBe('b')
    expect(wrapper.findAll('[role="tabpanel"]')[1]!.isVisible()).toBe(true)
  })

  it('enlaza cada tab con su panel mediante aria-controls y aria-labelledby', () => {
    const { wrapper } = mountTabs('a')
    const tab = wrapper.findAll('[role="tab"]')[0]!
    const panel = wrapper.findAll('[role="tabpanel"]')[0]!

    expect(tab.attributes('aria-controls')).toBe(panel.attributes('id'))
    expect(panel.attributes('aria-labelledby')).toBe(tab.attributes('id'))
  })

  it('navega con ArrowRight moviendo foco y selección', async () => {
    const { wrapper, active } = mountTabs('a')
    const [tabA, tabB] = wrapper.findAll('[role="tab"]')
    ;(tabA!.element as HTMLElement).focus()

    await tabA!.trigger('keydown', { key: 'ArrowRight' })

    expect(active.value).toBe('b')
    expect(document.activeElement).toBe(tabB!.element)
  })

  it('lanza un error claro si una pieza se usa fuera de <AppTabs>', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(() => mount(AppTab, { props: { id: 'x' } })).toThrow('dentro de <AppTabs>')
  })
})

describe('Alcance de provide', () => {
  it('usa el valor por defecto sin provider', () => {
    const wrapper = mount(ScopeBadge)

    expect(wrapper.text()).toBe('inyectado: global')
  })

  it('el provider más cercano gana y el valor es reactivo', async () => {
    const outer = ref('exterior')
    const Harness = defineComponent({
      setup: () => () =>
        h(ScopeProvider, { name: outer.value }, () => [
          h(ScopeBadge),
          h(ScopeProvider, { name: 'interior' }, () => h(ScopeBadge)),
        ]),
    })
    const wrapper = mount(Harness)

    expect(wrapper.findAllComponents(ScopeBadge).map((badge) => badge.text())).toEqual([
      'inyectado: exterior',
      'inyectado: interior',
    ])

    outer.value = 'renombrado'
    await wrapper.vm.$nextTick()

    expect(wrapper.findAllComponents(ScopeBadge)[0]!.text()).toBe('inyectado: renombrado')
  })
})
