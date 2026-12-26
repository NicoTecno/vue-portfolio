import type { RouteRecordRaw } from 'vue-router'

/**
 * Rutas de la feature (relativas: la app las monta dentro del layout principal).
 * Las vistas se cargan bajo demanda: cada una es su propio chunk del bundle.
 *
 * El detalle de una tarjeta es una RUTA HIJA de la del tablero: se renderiza en el <RouterView>
 * de `BoardView`, así el tablero queda visible y montado detrás del modal.
 */
export const boardsRoutes: RouteRecordRaw[] = [
  {
    path: 'boards',
    name: 'boards',
    component: () => import('./views/BoardsListView.vue'),
    meta: { title: 'Tableros' },
  },
  {
    path: 'boards/:boardId',
    name: 'board',
    component: () => import('./views/BoardView.vue'),
    props: true,
    meta: { title: 'Tablero' },
    children: [
      {
        path: 'tasks/:taskId',
        name: 'board-task',
        component: () => import('./views/TaskModalView.vue'),
        props: true,
      },
    ],
  },
]
