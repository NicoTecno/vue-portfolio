/*
 * API pública de la feature `team`. Las demás capas importan SOLO desde acá.
 * (Las vistas no se exportan: se cargan bajo demanda desde `teamRoutes`.)
 */
export { teamRoutes } from './routes'
export { useTeamStore } from './stores/useTeamStore'
