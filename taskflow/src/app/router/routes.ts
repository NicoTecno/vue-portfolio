import type { RouteRecordRaw } from 'vue-router'
import { authRoutes } from '@/features/auth'
import { boardsRoutes } from '@/features/boards'
import { settingsRoutes } from '@/features/settings'
import { teamRoutes } from '@/features/team'
import AppLayout from '../layouts/AppLayout.vue'
import AuthLayout from '../layouts/AuthLayout.vue'

/**
 * Mapa de rutas de la app. Cada feature declara las suyas (con sus vistas cargadas bajo demanda);
 * acá solo se deciden los layouts y dónde se monta cada grupo.
 *
 * Los guards (guards.ts) leen `meta`, que se HEREDA de padres a hijas: `requiresAuth` está una sola
 * vez en la ruta `/` y protege a todo lo que cuelga de ella.
 */
export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    component: AuthLayout,
    meta: { guestOnly: true },
    children: authRoutes,
  },
  {
    path: '/',
    component: AppLayout,
    meta: { requiresAuth: true },
    children: [
      { path: '', redirect: { name: 'boards' } },
      ...boardsRoutes,
      ...teamRoutes,
      ...settingsRoutes,
    ],
  },
  {
    path: '/forbidden',
    name: 'forbidden',
    component: () => import('../views/ForbiddenView.vue'),
    meta: { title: 'Sin acceso' },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('../views/NotFoundView.vue'),
    meta: { title: 'Página no encontrada' },
  },
]
