import type { Pinia } from 'pinia'
import { createRouter, createWebHistory, type Router, type RouterHistory } from 'vue-router'
import { installGuards } from './guards'
import { routes } from './routes'

export interface AppRouterOptions {
  pinia: Pinia
  /** Inyectable: los tests usan `createMemoryHistory()`. */
  history?: RouterHistory
}

export function createAppRouter(options: AppRouterOptions): Router {
  const router = createRouter({
    history: options.history ?? createWebHistory(import.meta.env.BASE_URL),
    routes,
    scrollBehavior(to, from, savedPosition) {
      if (savedPosition) return savedPosition
      if (to.hash) return { el: to.hash }

      // Abrir o cerrar el modal de una tarjeta, o tocar un filtro, NO debe mover el scroll del tablero.
      const page = to.matched[1]
      const samePage = page !== undefined && page === from.matched[1]
      return samePage && to.params.boardId === from.params.boardId ? false : { top: 0 }
    },
  })

  installGuards(router, options.pinia)
  return router
}
