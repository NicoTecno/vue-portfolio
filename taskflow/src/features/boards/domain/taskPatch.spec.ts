import { describe, expect, it } from 'vitest'
import { buildTask } from '@/testing/factories'
import { applyPatch, confirmPatch, revertPatch } from './taskPatch'

describe('applyPatch', () => {
  it('aplica solo los campos del parche y devuelve una tarjeta nueva', () => {
    const task = buildTask({ title: 'Original', priority: 'low' })

    const next = applyPatch(task, { title: 'Nuevo' })

    expect(next).toEqual({ ...task, title: 'Nuevo' })
    expect(next).not.toBe(task)
    expect(task.title).toBe('Original')
  })

  it('acepta null en los campos anulables', () => {
    const task = buildTask({ assigneeId: 'u_1', dueDate: '2026-12-01' })

    expect(applyPatch(task, { assigneeId: null, dueDate: null })).toMatchObject({
      assigneeId: null,
      dueDate: null,
    })
  })

  it('ignora los campos que vienen como undefined', () => {
    const task = buildTask({ title: 'Intacta' })

    expect(applyPatch(task, { title: undefined }).title).toBe('Intacta')
  })
})

describe('revertPatch', () => {
  it('devuelve el valor original de los campos que conservan el valor optimista', () => {
    const original = buildTask({ title: 'Antes', priority: 'low' })
    const patch = { title: 'Después', priority: 'high' } as const
    const optimistic = applyPatch(original, patch)

    expect(revertPatch(optimistic, original, patch)).toEqual(original)
  })

  it('no pisa un campo que cambió mientras la request estaba en vuelo', () => {
    const original = buildTask({ title: 'Antes', priority: 'low' })
    const patch = { title: 'Mi cambio', priority: 'high' } as const
    const optimistic = applyPatch(original, patch)
    const editedMeanwhile = { ...optimistic, title: 'Otra edición' }

    const reverted = revertPatch(editedMeanwhile, original, patch)

    expect(reverted.title).toBe('Otra edición')
    expect(reverted.priority).toBe('low')
  })
})

describe('confirmPatch', () => {
  it('adopta lo normalizado por el servidor y su updatedAt', () => {
    const original = buildTask({ title: 'Antes' })
    const patch = { title: '  Con espacios  ' }
    const optimistic = applyPatch(original, patch)
    const saved = { ...optimistic, title: 'Con espacios', updatedAt: '2026-02-02T00:00:00.000Z' }

    const confirmed = confirmPatch(optimistic, saved, patch)

    expect(confirmed.title).toBe('Con espacios')
    expect(confirmed.updatedAt).toBe('2026-02-02T00:00:00.000Z')
  })

  it('no pisa un campo que ya cambió por otro lado', () => {
    const original = buildTask({ title: 'Antes' })
    const patch = { title: 'Primero' }
    const optimistic = applyPatch(original, patch)
    const newerEdit = { ...optimistic, title: 'Segundo' }
    const saved = { ...optimistic, updatedAt: '2026-02-02T00:00:00.000Z' }

    expect(confirmPatch(newerEdit, saved, patch).title).toBe('Segundo')
  })
})
