import { describe, expect, it } from 'vitest'
import { getInitials, hueFromString } from './avatar'
import { formatShortDate, isOverdue, toIsoDate } from './date'
import { uid } from './id'

describe('getInitials / hueFromString', () => {
  it('toma la inicial del primer y del último nombre', () => {
    expect(getInitials('Ada Lovelace')).toBe('AL')
    expect(getInitials('  grace   brewster   hopper ')).toBe('GH')
  })

  it('con una sola palabra usa sus dos primeras letras; vacío devuelve «?»', () => {
    expect(getInitials('Linus')).toBe('LI')
    expect(getInitials('')).toBe('?')
    expect(getInitials('   ')).toBe('?')
  })

  it('el matiz es estable y está en el rango 0–359', () => {
    expect(hueFromString('Ada')).toBe(hueFromString('Ada'))
    expect(hueFromString('Ada')).not.toBe(hueFromString('Linus'))
    expect(hueFromString('cualquier cosa larga 123')).toBeGreaterThanOrEqual(0)
    expect(hueFromString('cualquier cosa larga 123')).toBeLessThan(360)
  })
})

describe('fechas', () => {
  it('toIsoDate usa la fecha local con ceros a la izquierda', () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05')
  })

  it('formatShortDate no corre el día por zona horaria', () => {
    expect(formatShortDate('2026-11-20')).toMatch(/20/)
    expect(formatShortDate('no-es-fecha')).toBe('no-es-fecha')
  })

  it('isOverdue vence recién al terminar el día indicado', () => {
    const dueDay = '2026-11-20'

    expect(isOverdue(dueDay, new Date(2026, 10, 20, 12, 0))).toBe(false)
    expect(isOverdue(dueDay, new Date(2026, 10, 21, 0, 0, 1))).toBe(true)
    expect(isOverdue('basura')).toBe(false)
  })
})

describe('uid', () => {
  it('genera ids distintos y respeta el prefijo', () => {
    const ids = new Set(Array.from({ length: 100 }, () => uid('t_')))

    expect(ids.size).toBe(100)
    expect([...ids].every((id) => id.startsWith('t_'))).toBe(true)
  })
})
