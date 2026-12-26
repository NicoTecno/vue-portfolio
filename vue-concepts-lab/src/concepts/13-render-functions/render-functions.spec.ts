import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { Comment, Fragment, h, isVNode, reactive } from 'vue'
import { DynamicHeading } from './DynamicHeading'
import { flattenSlot } from './flattenSlot'
import { SeparatedList } from './SeparatedList'
import { findView, views } from './views'

describe('DynamicHeading (componente funcional)', () => {
  it.each([1, 2, 3, 6] as const)('renderiza un <h%i> según la prop level', (level) => {
    const wrapper = mount(DynamicHeading, {
      props: { level },
      slots: { default: () => 'Título' },
    })

    expect(wrapper.element.tagName).toBe(`H${level}`)
    expect(wrapper.text()).toBe('Título')
  })
})

describe('flattenSlot', () => {
  it('reemplaza Fragments por sus hijos y descarta comentarios', () => {
    const nodes = [
      h('span', 'a'),
      h(Fragment, null, [h('span', 'b'), h('span', 'c')]),
      h(Comment, 'v-if'),
      h('span', 'd'),
    ]

    const flat = flattenSlot(nodes)

    expect(flat).toHaveLength(4)
    expect(flat.every((node) => isVNode(node) && node.type === 'span')).toBe(true)
  })

  it('aplana Fragments anidados', () => {
    const nodes = [h(Fragment, null, [h(Fragment, null, [h('i', 'x')]), h('i', 'y')])]

    expect(flattenSlot(nodes)).toHaveLength(2)
  })
})

describe('SeparatedList', () => {
  const separators = (wrapper: { findAll: (selector: string) => unknown[] }) =>
    wrapper.findAll('[aria-hidden="true"]')

  it('intercala el separador solo ENTRE elementos', () => {
    const wrapper = mount(SeparatedList, {
      props: { separator: '|' },
      slots: { default: () => [h('b', 'A'), h('b', 'B'), h('b', 'C')] },
    })

    expect(wrapper.text()).toBe('A|B|C')
    expect(separators(wrapper)).toHaveLength(2)
  })

  it('funciona con hijos generados por un v-for (Fragment) y con v-if falso (Comment)', () => {
    const wrapper = mount(SeparatedList, {
      slots: {
        default: () => [
          h(Fragment, null, [h('b', 'A'), h('b', 'B')]),
          h(Comment, 'v-if'),
          h('b', 'C'),
        ],
      },
    })

    expect(wrapper.text()).toBe('A·B·C')
  })

  it('con un solo hijo, o ninguno, no agrega separadores', () => {
    const single = mount(SeparatedList, { slots: { default: () => [h('b', 'solo')] } })
    const empty = mount(SeparatedList)

    expect(separators(single)).toHaveLength(0)
    expect(empty.text()).toBe('')
  })
})

describe('registro de vistas', () => {
  it('resuelve cada vista por clave y devuelve undefined si no existe', () => {
    for (const view of views) expect(findView(view.key)).toBe(view.component)

    expect(findView('inexistente')).toBeUndefined()
  })

  it('los componentes están marcados con markRaw: Vue no los envuelve en un Proxy', () => {
    for (const view of views) {
      const state = reactive({ current: view.component })

      expect(state.current).toBe(view.component)
    }
  })
})
