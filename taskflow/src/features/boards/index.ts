/*
 * API pública de la feature `boards`. Las demás capas importan SOLO desde acá.
 * Las vistas no se exportan: se cargan bajo demanda desde `boardsRoutes`.
 */
export { boardsRoutes } from './routes'
export { useBoardsStore } from './stores/useBoardsStore'
export { useBoardStore } from './stores/useBoardStore'
