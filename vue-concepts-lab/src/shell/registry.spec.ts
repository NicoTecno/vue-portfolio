import { describe, expect, it } from 'vitest'
import { findConcept, registry } from './registry'

describe('registry de conceptos', () => {
  it('descubre al menos un concepto', () => {
    expect(registry.length).toBeGreaterThan(0)
  })

  it('usa ids únicos y órdenes únicos en orden ascendente', () => {
    const ids = registry.map((entry) => entry.meta.id)
    const orders = registry.map((entry) => entry.meta.order)

    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(orders).size).toBe(orders.length)
    expect(orders).toEqual([...orders].sort((a, b) => a - b))
  })

  it('respeta la convención de carpeta NN-id', () => {
    for (const { meta, folder } of registry) {
      expect(folder).toBe(`${String(meta.order).padStart(2, '0')}-${meta.id}`)
    }
  })

  it('completa los campos obligatorios de meta', () => {
    for (const { meta } of registry) {
      // Un objeto por concepto: si falla, el diff dice qué concepto y qué campo.
      expect({
        id: meta.id,
        title: meta.title.length > 0,
        summary: meta.summary.length > 20,
        vueApis: meta.vueApis.length > 0,
        takeaways: meta.takeaways.length >= 3,
        pitfalls: meta.pitfalls.length >= 2,
        docs: /^https:\/\//.test(meta.docs),
      }).toEqual({
        id: meta.id,
        title: true,
        summary: true,
        vueApis: true,
        takeaways: true,
        pitfalls: true,
        docs: true,
      })
    }
  })

  it('findConcept devuelve la entrada correcta o undefined', () => {
    const first = registry[0]
    expect(first).toBeDefined()
    expect(findConcept(first!.meta.id)).toBe(first)
    expect(findConcept('no-existe')).toBeUndefined()
  })

  it('cada demo se puede cargar de forma perezosa', async () => {
    for (const entry of registry) {
      const component = await entry.loadDemo()
      expect({ folder: entry.folder, loaded: Boolean(component) }).toEqual({
        folder: entry.folder,
        loaded: true,
      })
    }
  })
})
