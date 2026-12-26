import type { RouteRecordRaw } from 'vue-router'

/**
 * Rutas de la feature. Cada feature declara las suyas (con sus vistas cargadas bajo demanda)
 * y la app decide dónde montarlas (app/router/routes.ts).
 */
export const teamRoutes: RouteRecordRaw[] = [
  {
    path: 'team',
    name: 'team',
    component: () => import('./views/TeamView.vue'),
    meta: { title: 'Equipo', permission: 'team:view' },
  },
]
