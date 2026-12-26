import { describe, expect, it } from 'vitest'
import { buildColumn } from '@/testing/factories'
import {
  computeDropIndex,
  insertTask,
  locateTask,
  moveTask,
  removeTask,
  resolveMove,
} from './columns'

const make = () => [
  buildColumn({ id: 'todo', taskIds: ['a', 'b', 'c'] }),
  buildColumn({ id: 'doing', taskIds: ['d'] }),
  buildColumn({ id: 'done', taskIds: [] }),
]

/** Resume las columnas como ['a,b,c', 'd', ''] para comparar el orden de un vistazo. */
const order = (columns: readonly { taskIds: readonly string[] }[]) =>
  columns.map((column) => column.taskIds.join(','))

describe('moveTask', () => {
  it('reordena dentro de la misma columna', () => {
    expect(order(moveTask(make(), 'a', 'todo', 2))).toEqual(['b,c,a', 'd', ''])
    expect(order(moveTask(make(), 'c', 'todo', 0))).toEqual(['c,a,b', 'd', ''])
  })

  it('mueve a otra columna en la posición pedida', () => {
    expect(order(moveTask(make(), 'b', 'doing', 0))).toEqual(['a,c', 'b,d', ''])
    expect(order(moveTask(make(), 'b', 'doing', 1))).toEqual(['a,c', 'd,b', ''])
  })

  it('acepta una columna vacía', () => {
    expect(order(moveTask(make(), 'c', 'done', 5))).toEqual(['a,b', 'd', 'c'])
  })

  it('acota índices fuera de rango y trata NaN como «al final»', () => {
    expect(order(moveTask(make(), 'c', 'todo', -3))).toEqual(['c,a,b', 'd', ''])
    expect(order(moveTask(make(), 'a', 'todo', 99))).toEqual(['b,c,a', 'd', ''])
    expect(order(moveTask(make(), 'a', 'todo', Number.NaN))).toEqual(['b,c,a', 'd', ''])
  })

  it('devuelve la MISMA referencia cuando no hay cambios', () => {
    const columns = make()

    expect(moveTask(columns, 'b', 'todo', 1)).toBe(columns) // ya estaba ahí
    expect(moveTask(columns, 'zzz', 'todo', 0)).toBe(columns) // tarjeta inexistente
    expect(moveTask(columns, 'a', 'nope', 0)).toBe(columns) // columna inexistente
  })

  it('no muta la entrada y reutiliza las columnas que no cambian', () => {
    const columns = make()
    const snapshot = JSON.stringify(columns)

    const next = moveTask(columns, 'a', 'doing', 0)

    expect(JSON.stringify(columns)).toBe(snapshot)
    expect(next).not.toBe(columns)
    expect(next[2]).toBe(columns[2]) // «done» no se tocó
    expect(next[0]).not.toBe(columns[0])
  })
})

describe('insertTask / removeTask / locateTask', () => {
  it('inserta al final por defecto y en una posición si se indica', () => {
    expect(order(insertTask(make(), 'doing', 'x'))).toEqual(['a,b,c', 'd,x', ''])
    expect(order(insertTask(make(), 'done', 'x', 0))).toEqual(['a,b,c', 'd', 'x'])
  })

  it('insertar es idempotente: una tarjeta existente se mueve, no se duplica', () => {
    expect(order(insertTask(make(), 'doing', 'a', 1))).toEqual(['b,c', 'd,a', ''])
  })

  it('ignora columnas inexistentes devolviendo la misma referencia', () => {
    const columns = make()
    expect(insertTask(columns, 'nope', 'x')).toBe(columns)
    expect(removeTask(columns, 'zzz')).toBe(columns)
  })

  it('quita y ubica tarjetas', () => {
    expect(order(removeTask(make(), 'd'))).toEqual(['a,b,c', '', ''])
    expect(locateTask(make(), 'd')).toEqual({ columnId: 'doing', columnIndex: 1, index: 0 })
    expect(locateTask(make(), 'zzz')).toBeNull()
  })
})

describe('resolveMove', () => {
  it('arriba y abajo recorren la columna y se detienen en los bordes', () => {
    const columns = make()

    expect(resolveMove(columns, 'a', 'down')).toEqual({ columnId: 'todo', index: 1 })
    expect(resolveMove(columns, 'c', 'down')).toBeNull()
    expect(resolveMove(columns, 'b', 'up')).toEqual({ columnId: 'todo', index: 0 })
    expect(resolveMove(columns, 'a', 'up')).toBeNull()
  })

  it('izquierda y derecha cambian de columna conservando la posición (acotada)', () => {
    const columns = make()

    expect(resolveMove(columns, 'b', 'right')).toEqual({ columnId: 'doing', index: 1 })
    expect(resolveMove(columns, 'c', 'right')).toEqual({ columnId: 'doing', index: 1 })
    expect(resolveMove(columns, 'd', 'right')).toEqual({ columnId: 'done', index: 0 })
    expect(resolveMove(columns, 'd', 'left')).toEqual({ columnId: 'todo', index: 0 })
  })

  it('no hay destino en los bordes del tablero ni para tarjetas desconocidas', () => {
    const columns = make()

    expect(resolveMove(columns, 'a', 'left')).toBeNull()
    expect(resolveMove(columns, 'zzz', 'right')).toBeNull()
  })

  it('el destino resuelto, aplicado con moveTask, mueve exactamente una posición', () => {
    const columns = make()
    const target = resolveMove(columns, 'a', 'down')

    expect(target).not.toBeNull()
    expect(order(moveTask(columns, 'a', target!.columnId, target!.index))).toEqual([
      'b,a,c',
      'd',
      '',
    ])
  })
})

describe('computeDropIndex', () => {
  const midpoints = [10, 30, 50]

  it.each([
    [5, 0],
    [10, 0],
    [11, 1],
    [35, 2],
    [999, 3],
  ])('puntero en y=%i → índice %i', (pointerY, expected) => {
    expect(computeDropIndex(midpoints, pointerY)).toBe(expected)
  })

  it('sin tarjetas el índice es 0', () => {
    expect(computeDropIndex([], 100)).toBe(0)
  })
})
