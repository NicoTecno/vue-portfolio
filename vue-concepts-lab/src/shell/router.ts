import { createRouter, createWebHistory } from 'vue-router'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('./HomeView.vue'),
    },
    {
      path: '/concepts/:id',
      name: 'concept',
      component: () => import('./ConceptView.vue'),
      // `props: true` entrega `:id` como prop: la vista no depende de `useRoute()`.
      props: true,
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('./NotFoundView.vue'),
    },
  ],
  scrollBehavior: (to, from, savedPosition) => {
    if (savedPosition) return savedPosition
    // Cambiar solo la query (filtros, paginación) no debe mover el scroll.
    if (to.path === from.path) return false
    return { top: 0 }
  },
})
