import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { describe, expect, it } from 'vitest'
import DataList from './DataList.vue'

interface User {
  id: number
  name: string
}

const users: User[] = [
  { id: 1, name: 'Ada' },
  { id: 2, name: 'Linus' },
]

describe('DataList (genérico + slots)', () => {
  it('renderiza el slot con scope item con índice y selección', () => {
    const wrapper = mount(DataList, {
      props: { items: users, selectedId: 2 },
      slots: {
        item: (slotProps: { item: { id: string | number }; index: number; selected: boolean }) =>
          h(
            'span',
            { class: 'cell' },
            `${slotProps.index}:${slotProps.item.id}:${slotProps.selected}`,
          ),
      },
    })

    expect(wrapper.findAll('.cell').map((cell) => cell.text())).toEqual(['0:1:false', '1:2:true'])
  })

  it('usa el contenido por defecto cuando no hay slot item', () => {
    const wrapper = mount(DataList, { props: { items: users } })

    expect(wrapper.findAll('button').map((button) => button.text())).toEqual(['1', '2'])
  })

  it('muestra el slot empty (o su fallback) cuando no hay datos', () => {
    const empty: User[] = []

    const withFallback = mount(DataList, { props: { items: empty } })
    expect(withFallback.text()).toContain('Sin elementos')

    const custom = mount(DataList, {
      props: { items: empty },
      slots: { empty: () => h('p', { class: 'empty' }, 'Nada por acá') },
    })
    expect(custom.get('.empty').text()).toBe('Nada por acá')
  })

  it('solo renderiza el header si se pasó el slot', () => {
    const without = mount(DataList, { props: { items: users } })
    expect(without.find('header').exists()).toBe(false)

    const withHeader = mount(DataList, {
      props: { items: users },
      slots: { header: (slotProps: { count: number }) => `Total ${slotProps.count}` },
    })
    expect(withHeader.get('header').text()).toBe('Total 2')
  })

  it('emite select con el item completo y marca aria-pressed', async () => {
    const wrapper = mount(DataList, { props: { items: users, selectedId: 1 } })
    const buttons = wrapper.findAll('button')

    expect(buttons[0]!.attributes('aria-pressed')).toBe('true')
    expect(buttons[1]!.attributes('aria-pressed')).toBe('false')

    await buttons[1]!.trigger('click')

    expect(wrapper.emitted('select')?.[0]).toEqual([users[1]])
  })
})
