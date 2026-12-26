import type { RouteRecordRaw } from 'vue-router'

/**
 * La app monta estas rutas bajo `/login` dentro del layout de autenticación;
 * por eso el path de la ruta hija es vacío.
 */
export const authRoutes: RouteRecordRaw[] = [
  {
    path: '',
    name: 'login',
    component: () => import('./views/LoginView.vue'),
    meta: { title: 'Iniciar sesión' },
  },
]
