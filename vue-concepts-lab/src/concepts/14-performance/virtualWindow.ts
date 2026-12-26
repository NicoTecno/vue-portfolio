export interface WindowInput {
  total: number
  itemHeight: number
  containerHeight: number
  scrollTop: number
  /** Filas extra renderizadas arriba y abajo para evitar "huecos" al scrollear rápido. */
  overscan?: number
}

export interface WindowResult {
  /** Índice de la primera fila a renderizar (inclusive). */
  start: number
  /** Índice de la última fila a renderizar (exclusivo). */
  end: number
  /** Desplazamiento vertical del bloque renderizado. */
  offsetTop: number
  /** Alto total del contenido virtual: define el largo de la barra de scroll. */
  totalHeight: number
}

/** Calcula qué filas hay que dibujar. Función pura: no toca el DOM ni Vue. */
export function computeWindow({
  total,
  itemHeight,
  containerHeight,
  scrollTop,
  overscan = 3,
}: WindowInput): WindowResult {
  const totalHeight = total * itemHeight
  const maxScroll = Math.max(0, totalHeight - containerHeight)
  const safeScroll = Math.min(Math.max(0, scrollTop), maxScroll)

  const firstVisible = Math.floor(safeScroll / itemHeight)
  const visibleCount = Math.ceil(containerHeight / itemHeight)

  const start = Math.max(0, firstVisible - overscan)
  const end = Math.min(total, firstVisible + visibleCount + overscan)

  return { start, end, offsetTop: start * itemHeight, totalHeight }
}
