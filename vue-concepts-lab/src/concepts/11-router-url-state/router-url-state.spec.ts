import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, ref } from 'vue'
import {
  createMemoryHistory,
  createRouter,
  isNavigationFailure,
  NavigationFailureType,
  RouterView,
} from 'vue-router'
import { withSetup } from '@/testing/withSetup'
import { movies, queryCatalog } from './catalogData'
import { useNumberQuery, useStringQuery } from './useRouteQuery'
import { useUnsavedChangesGuard } from './useUnsavedChangesGuard'

const Blank = defineComponent({ render: () => h('div') })

async function createTestRouter(initial = '/') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: Blank }],
  })
  await router.push(initial)
  await router.isReady()
  return router
}

describe('queryCatalog (lógica pura)', () => {
  const base = { q: '', sort: 'title', page: 1, pageSize: 6 } as const

  it('filtra por título sin distinguir mayúsculas', () => {
    const result = queryCatalog(movies, { ...base, q: 'ALIEN' })

    expect(result.items.map((movie) => movie.title)).toEqual(['Alien'])
    expect(result.total).toBe(1)
  })

  it('ordena por año ascendente o por título', () => {
    const byYear = queryCatalog(movies, { ...base, sort: 'year' })
    const byTitle = queryCatalog(movies, { ...base, sort: 'title' })

    expect(byYear.items[0]?.title).toBe('Metrópolis')
    expect(byTitle.items[0]?.title).toBe('2001: Odisea del espacio')
  })

  it('pagina y acota páginas fuera de rango', () => {
    const first = queryCatalog(movies, base)
    const beyond = queryCatalog(movies, { ...base, page: 99 })
    const negative = queryCatalog(movies, { ...base, page: -3 })

    expect(first.items).toHaveLength(6)
    expect(first.pages).toBe(Math.ceil(movies.length / 6))
    expect(beyond.page).toBe(first.pages)
    expect(negative.page).toBe(1)
  })

  it('con cero resultados devuelve una única página vacía', () => {
    const result = queryCatalog(movies, { ...base, q: 'zzz' })

    expect(result).toMatchObject({ items: [], total: 0, pages: 1, page: 1 })
  })
})

describe('useRouteQuery', () => {
  it('lee la URL y usa el default cuando falta o es inválido', async () => {
    const router = await createTestRouter('/?q=alien&page=abc')
    const { result, app } = withSetup(
      () => ({
        q: useStringQuery('q'),
        page: useNumberQuery('page', 1),
        sort: useStringQuery('sort', 'title'),
      }),
      (instance) => instance.use(router),
    )

    expect(result.q.value).toBe('alien')
    expect(result.page.value).toBe(1) // "abc" no es un número
    expect(result.sort.value).toBe('title') // no está en la URL
    app.unmount()
  })

  it('escribe en la URL con replace y omite los valores por defecto', async () => {
    const router = await createTestRouter()
    const replace = vi.spyOn(router, 'replace')
    const push = vi.spyOn(router, 'push')
    const { result, app } = withSetup(
      () => ({ q: useStringQuery('q'), page: useNumberQuery('page', 1) }),
      (instance) => instance.use(router),
    )

    result.q.value = 'vue'
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ q: 'vue' })

    result.page.value = 3
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ q: 'vue', page: '3' })

    result.page.value = 1 // igual al default → se quita de la URL
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ q: 'vue' })

    expect(replace).toHaveBeenCalled()
    expect(push).not.toHaveBeenCalled()
    app.unmount()
  })

  it('reacciona a cambios de ruta hechos desde afuera (botón Atrás, links)', async () => {
    const router = await createTestRouter()
    const { result, app } = withSetup(
      () => useStringQuery('q'),
      (instance) => instance.use(router),
    )
    expect(result.value).toBe('')

    await router.push('/?q=matrix')

    expect(result.value).toBe('matrix')
    app.unmount()
  })
})

describe('useUnsavedChangesGuard', () => {
  async function setupGuardApp(options: { dirty: boolean; confirmLeave: () => boolean }) {
    const dirty = ref(options.dirty)
    const FormPage = defineComponent({
      setup() {
        useUnsavedChangesGuard(() => dirty.value, options.confirmLeave)
        return () => h('p', 'formulario')
      },
    })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/form', component: FormPage },
        { path: '/other', component: Blank },
      ],
    })

    // Se navega ANTES de instalar el router: así no hay navegación inicial pendiente
    // y <RouterView> monta FormPage (y registra el guard) apenas se monta la app.
    await router.push('/form')
    await router.isReady()

    const app = createApp({ render: () => h(RouterView) })
    app.use(router)
    app.mount(document.createElement('div'))

    return { router, app, dirty }
  }

  it('cancela la navegación si hay cambios y el usuario NO confirma', async () => {
    const confirmLeave = vi.fn(() => false)
    const { router, app } = await setupGuardApp({ dirty: true, confirmLeave })

    const failure = await router.push('/other')

    expect(confirmLeave).toHaveBeenCalledTimes(1)
    expect(isNavigationFailure(failure, NavigationFailureType.aborted)).toBe(true)
    expect(router.currentRoute.value.path).toBe('/form')
    app.unmount()
  })

  it('deja salir si el usuario confirma', async () => {
    const { router, app } = await setupGuardApp({ dirty: true, confirmLeave: () => true })

    await router.push('/other')

    expect(router.currentRoute.value.path).toBe('/other')
    app.unmount()
  })

  it('no pregunta nada cuando no hay cambios sin guardar', async () => {
    const confirmLeave = vi.fn(() => false)
    const { router, app } = await setupGuardApp({ dirty: false, confirmLeave })

    await router.push('/other')

    expect(confirmLeave).not.toHaveBeenCalled()
    expect(router.currentRoute.value.path).toBe('/other')
    app.unmount()
  })
})
