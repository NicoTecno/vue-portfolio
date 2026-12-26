import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { eventually } from '@/testing/dom'
import { withSetup } from '@/testing/withSetup'
import { useBoardFilters } from './useBoardFilters'

const DELAY = 20

let router: Router

beforeEach(() => {
  router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: { render: () => null } }],
  })
})

/** Navega a `url`, monta el composable con el router instalado y devuelve sus filtros. */
async function setup(url = '/') {
  await router.push(url)
  await router.isReady()
  return withSetup(
    () => useBoardFilters(DELAY),
    (app) => {
      app.use(router)
    },
  )
}

const query = () => router.currentRoute.value.query

describe('useBoardFilters', () => {
  it('arranca con lo que diga la URL', async () => {
    const { result: filters, app } = await setup('/?q=plan&priority=high&assignee=u_ada')

    expect(filters.search.value).toBe('plan')
    expect(filters.filters.value).toEqual({ q: 'plan', priority: 'high', assignee: 'u_ada' })
    expect(filters.active.value).toBe(true)
    app.unmount()
  })

  it('sin parámetros no hay filtros activos', async () => {
    const { result: filters, app } = await setup('/')

    expect(filters.filters.value).toEqual({ q: '', priority: 'all', assignee: 'all' })
    expect(filters.active.value).toBe(false)
    app.unmount()
  })

  it('el texto se vuelca a la URL recién después del debounce', async () => {
    const { result: filters, app } = await setup()

    filters.search.value = 'plan'
    expect(query().q).toBeUndefined() // todavía no: se está «escribiendo»

    await eventually(() => expect(query().q).toBe('plan'))
    expect(filters.filters.value.q).toBe('plan')
    app.unmount()
  })

  it('varias teclas seguidas producen una sola navegación', async () => {
    const { result: filters, app } = await setup()
    const replace = vi.spyOn(router, 'replace')

    for (const text of ['p', 'pl', 'pla', 'plan']) {
      filters.search.value = text
      await Promise.resolve() // una «tecla» por turno de microtareas: ningún timer llega a vencer
    }

    await eventually(() => expect(query().q).toBe('plan'))
    expect(replace).toHaveBeenCalledTimes(1)
    app.unmount()
  })

  it('un cambio que viene de la URL (atrás, un link compartido) vuelve al input sin rebotar', async () => {
    const { result: filters, app } = await setup()
    const replace = vi.spyOn(router, 'replace')

    await router.replace({ query: { q: 'otro' } })
    await eventually(() => expect(filters.search.value).toBe('otro'))

    await new Promise((resolve) => setTimeout(resolve, DELAY * 3)) // dejamos vencer el debounce
    expect(replace).toHaveBeenCalledTimes(1) // la nuestra, la del test: el composable no escribió de vuelta
    app.unmount()
  })

  it('una prioridad desconocida en la URL vuelve a «todas»', async () => {
    const { result: filters, app } = await setup('/?priority=urgentisima')

    expect(filters.priority.value).toBe('all')
    app.unmount()
  })

  it('cambiar la prioridad la guarda en la URL y «todas» la quita', async () => {
    const { result: filters, app } = await setup()

    filters.priority.value = 'high'
    await eventually(() => expect(query().priority).toBe('high'))

    filters.priority.value = 'all'
    await eventually(() => expect(query().priority).toBeUndefined())
    app.unmount()
  })

  it('clear quita los tres filtros con una sola navegación y respeta los demás parámetros', async () => {
    const { result: filters, app } = await setup(
      '/?q=hola&priority=high&assignee=u_ada&vista=compacta',
    )
    const replace = vi.spyOn(router, 'replace')

    filters.clear()

    await eventually(() => expect(query()).toEqual({ vista: 'compacta' }))
    expect(replace).toHaveBeenCalledTimes(1)
    expect(filters.search.value).toBe('')
    expect(filters.active.value).toBe(false)
    app.unmount()
  })
})
