import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { buildTask, buildUser } from '@/testing/factories'
import type { Task } from '../domain/types'
import TaskForm from './TaskForm.vue'

const MEMBERS = [buildUser({ id: 'u_ana', name: 'Ana' }), buildUser({ id: 'u_beto', name: 'Beto' })]

const baseTask = (overrides: Partial<Task> = {}) =>
  buildTask({
    id: 't_1',
    title: 'Original',
    description: 'Detalle',
    priority: 'medium',
    assigneeId: null,
    dueDate: null,
    ...overrides,
  })

function mountForm(options: { task?: Task; canEdit?: boolean } = {}) {
  const wrapper = mount(TaskForm, {
    props: { task: options.task ?? baseTask(), members: MEMBERS, canEdit: options.canEdit },
    attachTo: document.body,
  })

  /** Busca el control a partir del texto de su etiqueta, como lo haría una persona. */
  function field<T extends Element = HTMLInputElement>(label: string) {
    const id = wrapper
      .findAll('label')
      .find((candidate) => candidate.text() === label)
      ?.attributes('for')
    if (!id) throw new Error(`No hay un campo con la etiqueta «${label}»`)
    return wrapper.get<T>(`[id="${id}"]`)
  }

  function button(text: string) {
    const found = wrapper.findAll('button').find((candidate) => candidate.text() === text)
    if (!found) throw new Error(`No hay un botón «${text}»`)
    return found
  }

  const submit = () => wrapper.get('form').trigger('submit')

  return { wrapper, field, button, submit }
}

describe('TaskForm · envío', () => {
  it('sin cambios, Guardar equivale a cancelar', async () => {
    const { wrapper, submit } = mountForm()

    await submit()

    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })

  it('emite solo los campos que cambiaron, con el título sin espacios sobrantes', async () => {
    const { wrapper, field, submit } = mountForm()

    await field('Título').setValue('  Título nuevo  ')
    await field<HTMLSelectElement>('Prioridad').setValue('high')
    await submit()

    expect(wrapper.emitted('submit')).toEqual([[{ title: 'Título nuevo', priority: 'high' }]])
  })

  it('asignar a alguien envía su id, y dejar «Sin asignar» envía null', async () => {
    const assign = mountForm()
    await assign.field<HTMLSelectElement>('Responsable').setValue('u_ana')
    await assign.submit()
    expect(assign.wrapper.emitted('submit')).toEqual([[{ assigneeId: 'u_ana' }]])

    const unassign = mountForm({ task: baseTask({ assigneeId: 'u_ana' }) })
    await unassign.field<HTMLSelectElement>('Responsable').setValue('')
    await unassign.submit()
    expect(unassign.wrapper.emitted('submit')).toEqual([[{ assigneeId: null }]])
  })

  it('la fecha límite se envía como YYYY-MM-DD y vaciarla envía null', async () => {
    const set = mountForm()
    await set.field('Fecha límite').setValue('2026-12-31')
    await set.submit()
    expect(set.wrapper.emitted('submit')).toEqual([[{ dueDate: '2026-12-31' }]])

    const clear = mountForm({ task: baseTask({ dueDate: '2026-12-31' }) })
    await clear.field('Fecha límite').setValue('')
    await clear.submit()
    expect(clear.wrapper.emitted('submit')).toEqual([[{ dueDate: null }]])
  })
})

describe('TaskForm · validación', () => {
  it('un título vacío muestra el error, enfoca el campo y no emite nada', async () => {
    const { wrapper, field, submit } = mountForm()
    const title = field('Título')

    await title.setValue('   ')
    await submit()

    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.get('[role="alert"]').text()).toBe('El título es obligatorio.')
    expect(document.activeElement).toBe(title.element)
  })

  it('un título de más de 120 caracteres se rechaza', async () => {
    const { wrapper, field, submit } = mountForm()

    await field('Título').setValue('x'.repeat(121))
    await submit()

    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.get('[role="alert"]').text()).toBe('El título admite hasta 120 caracteres.')
  })
})

describe('TaskForm · permisos y eventos', () => {
  it('sin permiso de edición es de solo lectura', async () => {
    const { wrapper, field, submit } = mountForm({ canEdit: false })

    expect(field('Título').attributes('readonly')).toBeDefined()
    expect(field<HTMLSelectElement>('Prioridad').attributes('disabled')).toBeDefined()
    expect(wrapper.findAll('button').map((candidate) => candidate.text())).toEqual(['Cerrar'])

    await submit()

    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('Eliminar y Cancelar avisan al componente padre', async () => {
    const { wrapper, button } = mountForm()

    await button('Eliminar').trigger('click')
    await button('Cancelar').trigger('click')

    expect(wrapper.emitted('delete')).toHaveLength(1)
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })

  it('isDirty() le dice al padre si hay cambios sin guardar', async () => {
    const { wrapper, field } = mountForm()
    expect(wrapper.vm.isDirty()).toBe(false)

    await field('Descripción').setValue('Otro detalle')

    expect(wrapper.vm.isDirty()).toBe(true)
  })
})
