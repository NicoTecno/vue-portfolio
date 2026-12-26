import { describe, expect, it } from 'vitest'
import { buildTask } from '@/testing/factories'
import {
  DEFAULT_FILTERS,
  filterTasks,
  isFiltering,
  parsePriorityFilter,
  type TaskFilters,
} from './filters'

const tasks = [
  buildTask({ id: 'a', title: 'Revisión de código', priority: 'high', assigneeId: 'u1' }),
  buildTask({
    id: 'b',
    title: 'Escribir documentación',
    description: 'Guía para nuevos miembros',
    priority: 'low',
    assigneeId: null,
  }),
  buildTask({ id: 'c', title: 'Deploy', priority: 'high', assigneeId: 'u2' }),
]

const ids = (list: readonly { id: string }[]) => list.map((task) => task.id)
const filters = (patch: Partial<TaskFilters>): TaskFilters => ({ ...DEFAULT_FILTERS, ...patch })

describe('filterTasks', () => {
  it('sin filtros devuelve la misma lista (misma referencia)', () => {
    expect(filterTasks(tasks, DEFAULT_FILTERS)).toBe(tasks)
    expect(filterTasks(tasks, filters({ q: '   ' }))).toBe(tasks)
  })

  it('busca en título y descripción sin distinguir mayúsculas ni tildes', () => {
    expect(ids(filterTasks(tasks, filters({ q: 'revision' })))).toEqual(['a'])
    expect(ids(filterTasks(tasks, filters({ q: 'NUEVOS' })))).toEqual(['b'])
    expect(ids(filterTasks(tasks, filters({ q: 'no existe' })))).toEqual([])
  })

  it('filtra por prioridad', () => {
    expect(ids(filterTasks(tasks, filters({ priority: 'high' })))).toEqual(['a', 'c'])
  })

  it('filtra por persona asignada o por «sin asignar»', () => {
    expect(ids(filterTasks(tasks, filters({ assignee: 'u2' })))).toEqual(['c'])
    expect(ids(filterTasks(tasks, filters({ assignee: 'none' })))).toEqual(['b'])
  })

  it('combina los filtros con AND', () => {
    expect(ids(filterTasks(tasks, filters({ priority: 'high', assignee: 'u2' })))).toEqual(['c'])
    expect(ids(filterTasks(tasks, filters({ priority: 'low', assignee: 'u2' })))).toEqual([])
  })
})

describe('isFiltering / parsePriorityFilter', () => {
  it('detecta cuándo hay algún filtro activo', () => {
    expect(isFiltering(DEFAULT_FILTERS)).toBe(false)
    expect(isFiltering(filters({ q: 'x' }))).toBe(true)
    expect(isFiltering(filters({ priority: 'low' }))).toBe(true)
    expect(isFiltering(filters({ assignee: 'none' }))).toBe(true)
  })

  it('una prioridad inválida en la URL vuelve a «all»', () => {
    expect(parsePriorityFilter('high')).toBe('high')
    expect(parsePriorityFilter('urgentísima')).toBe('all')
    expect(parsePriorityFilter('')).toBe('all')
  })
})
