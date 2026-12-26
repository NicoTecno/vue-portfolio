import { ref } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { createBoardDnd } from './useBoardDnd'

interface FakeDrag {
  event: DragEvent
  preventDefault: ReturnType<typeof vi.fn>
  dataTransfer: { effectAllowed: string; dropEffect: string; setData: ReturnType<typeof vi.fn> }
}

/** jsdom no trae `DragEvent`: alcanza con un objeto que tenga lo que el controlador lee. */
function fakeDrag(
  init: {
    clientY?: number
    currentTarget?: EventTarget | null
    relatedTarget?: EventTarget | null
  } = {},
): FakeDrag {
  const preventDefault = vi.fn()
  const dataTransfer = { effectAllowed: 'none', dropEffect: 'none', setData: vi.fn() }
  const event = {
    clientY: 0,
    currentTarget: null,
    relatedTarget: null,
    ...init,
    preventDefault,
    dataTransfer,
  } as unknown as DragEvent
  return { event, preventDefault, dataTransfer }
}

/** Una columna con tarjetas apiladas de 100 px de alto: A (centro en 50), B (150) y C (250). */
function buildZone(): HTMLElement {
  const zone = document.createElement('div')
  for (const [position, id] of ['A', 'B', 'C'].entries()) {
    const card = document.createElement('article')
    card.dataset.taskId = id
    card.getBoundingClientRect = () => ({ top: position * 100, height: 100 }) as DOMRect
    zone.append(card)
  }
  return zone
}

function setup(enabled = true) {
  const onMove = vi.fn()
  const dnd = createBoardDnd({ enabled, onMove })
  return { dnd, onMove }
}

describe('createBoardDnd · startDrag', () => {
  it('registra la tarjeta arrastrada y prepara la transferencia', () => {
    const { dnd } = setup()
    const drag = fakeDrag()

    dnd.startDrag(drag.event, 'B')

    expect(dnd.draggingId.value).toBe('B')
    expect(drag.dataTransfer.effectAllowed).toBe('move')
    expect(drag.dataTransfer.setData).toHaveBeenCalledWith('text/plain', 'B') // Firefox lo exige
  })

  it('desactivado cancela el arrastre, y `enabled` puede ser reactivo', () => {
    const enabled = ref(false)
    const dnd = createBoardDnd({ enabled, onMove: vi.fn() })
    const blocked = fakeDrag()

    dnd.startDrag(blocked.event, 'B')

    expect(blocked.preventDefault).toHaveBeenCalled()
    expect(dnd.draggingId.value).toBeNull()

    enabled.value = true
    dnd.startDrag(fakeDrag().event, 'B')
    expect(dnd.draggingId.value).toBe('B')
  })
})

describe('createBoardDnd · overColumn', () => {
  it('calcula la posición contando solo las otras tarjetas', () => {
    const { dnd } = setup()
    const zone = buildZone()
    dnd.startDrag(fakeDrag().event, 'B')

    const hoverAt = (clientY: number) =>
      dnd.overColumn(fakeDrag({ clientY, currentTarget: zone }).event, 'col-1')

    hoverAt(10) // arriba de todo
    expect(dnd.dropTarget.value).toEqual({ columnId: 'col-1', index: 0 })

    hoverAt(60) // ya pasó el centro de A (50)
    expect(dnd.dropTarget.value).toEqual({ columnId: 'col-1', index: 1 })

    hoverAt(400) // más abajo que C; la propia B no cuenta
    expect(dnd.dropTarget.value).toEqual({ columnId: 'col-1', index: 2 })
  })

  it('permite soltar (cancela el default del navegador) y marca el efecto «move»', () => {
    const { dnd } = setup()
    dnd.startDrag(fakeDrag().event, 'B')
    const over = fakeDrag({ currentTarget: buildZone() })

    dnd.overColumn(over.event, 'col-1')

    expect(over.preventDefault).toHaveBeenCalled()
    expect(over.dataTransfer.dropEffect).toBe('move')
  })

  it('ignora lo que no es una tarjeta (un archivo, un texto seleccionado…)', () => {
    const { dnd } = setup()
    const over = fakeDrag({ currentTarget: buildZone() })

    dnd.overColumn(over.event, 'col-1')

    expect(over.preventDefault).not.toHaveBeenCalled()
    expect(dnd.dropTarget.value).toBeNull()
  })
})

describe('createBoardDnd · leaveColumn', () => {
  it('solo limpia el destino cuando el puntero sale de la columna, no al pasar sobre un hijo', () => {
    const { dnd } = setup()
    const zone = buildZone()
    const child = zone.querySelector('article')
    dnd.startDrag(fakeDrag().event, 'B')
    dnd.overColumn(fakeDrag({ clientY: 10, currentTarget: zone }).event, 'col-1')

    dnd.leaveColumn(fakeDrag({ currentTarget: zone, relatedTarget: child }).event, 'col-1')
    expect(dnd.dropTarget.value).not.toBeNull()

    dnd.leaveColumn(fakeDrag({ currentTarget: zone, relatedTarget: document.body }).event, 'col-1')
    expect(dnd.dropTarget.value).toBeNull()
  })

  it('no borra el destino de otra columna', () => {
    const { dnd } = setup()
    const zone = buildZone()
    dnd.startDrag(fakeDrag().event, 'B')
    dnd.overColumn(fakeDrag({ clientY: 10, currentTarget: zone }).event, 'col-2')

    dnd.leaveColumn(fakeDrag({ currentTarget: zone, relatedTarget: null }).event, 'col-1')

    expect(dnd.dropTarget.value).toEqual({ columnId: 'col-2', index: 0 })
  })
})

describe('createBoardDnd · drop y endDrag', () => {
  it('soltar avisa con onMove, limpia el estado y cancela el default del navegador', () => {
    const { dnd, onMove } = setup()
    dnd.startDrag(fakeDrag().event, 'B')
    dnd.overColumn(fakeDrag({ clientY: 60, currentTarget: buildZone() }).event, 'col-2')
    const drop = fakeDrag()

    dnd.drop(drop.event)

    expect(onMove).toHaveBeenCalledTimes(1)
    expect(onMove).toHaveBeenCalledWith('B', { columnId: 'col-2', index: 1 })
    expect(drop.preventDefault).toHaveBeenCalled()
    expect(dnd.draggingId.value).toBeNull()
    expect(dnd.dropTarget.value).toBeNull()
  })

  it('soltar sin haber pasado sobre una columna no mueve nada, pero limpia', () => {
    const { dnd, onMove } = setup()
    dnd.startDrag(fakeDrag().event, 'B')

    dnd.drop(fakeDrag().event)

    expect(onMove).not.toHaveBeenCalled()
    expect(dnd.draggingId.value).toBeNull()
  })

  it('soltar algo que no es una tarjeta se ignora', () => {
    const { dnd, onMove } = setup()
    const drop = fakeDrag()

    dnd.drop(drop.event)

    expect(onMove).not.toHaveBeenCalled()
    expect(drop.preventDefault).not.toHaveBeenCalled()
  })

  it('endDrag (arrastre cancelado con Esc) deja todo como al principio', () => {
    const { dnd } = setup()
    dnd.startDrag(fakeDrag().event, 'B')
    dnd.overColumn(fakeDrag({ clientY: 10, currentTarget: buildZone() }).event, 'col-1')

    dnd.endDrag()

    expect(dnd.draggingId.value).toBeNull()
    expect(dnd.dropTarget.value).toBeNull()
  })
})
