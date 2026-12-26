import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { config } from '@/core/config'
import { createMemoryStorage } from '@/core/storage'
import { useAuthStore } from '@/features/auth'
import { useBoardStore } from '@/features/boards'
import { bootApp, signIn, type BootedApp, type BootOptions } from '@/testing/app'
import { choose, eventually, findByText, requireElement, submit, typeInto } from '@/testing/dom'
import { buildTask } from '@/testing/factories'

/*
 * Tests de integración: la aplicación REAL (composition root, router, guards, stores, vistas y el
 * servidor simulado) montada en jsdom. No se mockea nada de la app: se la usa como una persona
 * (clics y texto) y se verifica lo que se ve y lo que quedó guardado en el «servidor».
 */

const running: BootedApp[] = []

async function boot(options: BootOptions = {}): Promise<BootedApp> {
  const app = await bootApp(options)
  running.push(app)
  return app
}

/** Arranca la app, inicia sesión con una cuenta demo y deja la ruta en `path`. */
async function bootSignedIn(
  email: string,
  path: string,
  options: BootOptions = {},
): Promise<BootedApp> {
  const app = await boot({ path, ...options })
  await signIn(app, email)
  return app
}

afterEach(() => {
  for (const app of running.splice(0)) app.unmount()
  // `useThemeSync` escribe en el <html> real: se deja limpio para el próximo test.
  delete document.documentElement.dataset.theme
  document.documentElement.style.colorScheme = ''
})

const text = (app: BootedApp): string => app.host.textContent ?? ''
const routeName = (app: BootedApp) => app.router.currentRoute.value.name
const cardSelector = (taskId: string) => `[data-task-id="${taskId}"]`
const dialog = () => requireElement(document.body, '[role="dialog"]')

/** Título de la columna donde está una tarjeta HOY en pantalla (lo que ve la persona, no el state). */
function columnOf(app: BootedApp, taskId: string): string | undefined {
  return app.host
    .querySelector(cardSelector(taskId))
    ?.closest('section.column')
    ?.querySelector('h2')
    ?.textContent?.trim()
}

const moveButton = (app: BootedApp, taskId: string, direction: 'left' | 'right' | 'up' | 'down') =>
  requireElement<HTMLButtonElement>(app.host, `${cardSelector(taskId)} [data-move="${direction}"]`)

const pressEscapeInDialog = () =>
  dialog().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))

/** Abre «Lanzamiento v2» y espera a que se dibujen las tarjetas. */
async function openLaunchBoard(email = 'ada@taskflow.dev'): Promise<BootedApp> {
  const app = await bootSignedIn(email, '/boards/b_launch')
  await eventually(() => requireElement(app.host, cardSelector('t_launch_1')))
  return app
}

describe('Autenticación y rutas', () => {
  it('una ruta protegida lleva al login y, al iniciar sesión, vuelve a donde se quería ir', async () => {
    const app = await boot({ path: '/boards/b_launch' })

    expect(routeName(app)).toBe('login')
    expect(app.router.currentRoute.value.query.redirect).toBe('/boards/b_launch')

    await signIn(app, 'ada@taskflow.dev')

    expect(app.router.currentRoute.value.fullPath).toBe('/boards/b_launch')
    await eventually(() => expect(text(app)).toContain('Lanzamiento v2'))
  })

  it('credenciales incorrectas muestran el mensaje del servidor y no inician sesión', async () => {
    const app = await boot({ path: '/login' })
    const email = await eventually(() =>
      requireElement<HTMLInputElement>(app.host, 'input[type="email"]'),
    )

    typeInto(email, 'ada@taskflow.dev')
    typeInto(requireElement<HTMLInputElement>(app.host, 'input[type="password"]'), 'incorrecta')
    submit(requireElement<HTMLFormElement>(app.host, 'form'))

    await eventually(() => expect(text(app)).toContain('Email o contraseña incorrectos.'))
    expect(routeName(app)).toBe('login')
    expect(useAuthStore(app.pinia).isAuthenticated).toBe(false)
    expect(app.toast.toasts).toHaveLength(0) // un 401 sin sesión previa no es «sesión vencida»
  })

  it('la sesión sobrevive a un reload (mismo storage) y se valida contra el servidor', async () => {
    const storage = createMemoryStorage()
    const first = await boot({ path: '/boards', storage })
    await signIn(first, 'grace@taskflow.dev')
    await eventually(() => expect(storage.getItem(config.storageKeys.session)).toContain('tok_'))
    first.unmount()

    const second = await boot({ path: '/boards', storage }) // «recargar la página»

    expect(routeName(second)).toBe('boards') // no pidió iniciar sesión otra vez
    await eventually(() => expect(text(second)).toContain('Grace Hopper'))
    expect(useAuthStore(second.pinia).isAuthenticated).toBe(true)
  })

  it('un token guardado que el servidor ya no reconoce lleva al login con un aviso', async () => {
    const storage = createMemoryStorage()
    storage.setItem(
      config.storageKeys.session,
      JSON.stringify({
        token: 'tok_viejo',
        user: { id: 'u_ada', name: 'Ada Lovelace', email: 'ada@taskflow.dev', role: 'admin' },
      }),
    )

    const app = await boot({ path: '/boards', storage })

    await eventually(() => expect(routeName(app)).toBe('login'))
    expect(app.toast.toasts.map((toast) => toast.message)).toContain(
      'Tu sesión expiró. Iniciá sesión de nuevo.',
    )
    expect(useAuthStore(app.pinia).isAuthenticated).toBe(false)
  })

  it('cerrar sesión vuelve al login y deja la sesión guardada vacía', async () => {
    const app = await bootSignedIn('ada@taskflow.dev', '/boards')
    const logout = await eventually(() =>
      requireElement<HTMLButtonElement>(app.host, 'button[aria-label="Cerrar sesión"]'),
    )

    logout.click()

    await eventually(() => expect(routeName(app)).toBe('login'))
    await eventually(() =>
      expect(JSON.parse(app.storage.getItem(config.storageKeys.session) ?? 'null')).toEqual({
        token: null,
        user: null,
      }),
    )
  })

  it('una URL que no existe muestra la página «no encontrada»', async () => {
    const app = await boot({ path: '/esto-no-existe' })

    expect(routeName(app)).toBe('not-found')
    await eventually(() => expect(text(app)).toContain('No encontramos esa página'))
  })
})

describe('Permisos por rol', () => {
  it('un miembro no ve «Equipo» en el menú y, si escribe la URL, termina en «sin acceso»', async () => {
    const app = await bootSignedIn('grace@taskflow.dev', '/boards')
    const nav = await eventually(() => requireElement(app.host, 'nav[aria-label="Principal"]'))
    expect(nav.textContent).toContain('Tableros')
    expect(nav.textContent).not.toContain('Equipo')

    await app.router.push('/team')

    expect(routeName(app)).toBe('forbidden')
    await eventually(() => expect(text(app)).toContain('No tenés acceso a esta página'))
  })

  it('un usuario de solo lectura ve el tablero, pero sin controles para modificarlo', async () => {
    const app = await openLaunchBoard('alan@taskflow.dev')

    expect(text(app)).toContain('Tenés acceso de solo lectura en este tablero.')
    expect(app.host.querySelectorAll('[data-move]')).toHaveLength(0)
    expect(text(app)).not.toContain('Agregar tarjeta')
  })

  it('un administrador cambia el rol de otra persona y queda guardado en el servidor', async () => {
    const app = await bootSignedIn('ada@taskflow.dev', '/team')
    const label = await eventually(() => {
      const found = findByText<HTMLLabelElement>(app.host, 'label', 'Rol de Grace Hopper')
      if (!found) throw new Error('Todavía no se cargó el equipo')
      return found
    })

    choose(requireElement<HTMLSelectElement>(app.host, `[id="${label.htmlFor}"]`), 'viewer')

    await eventually(() =>
      expect(app.api.db.users.find((user) => user.id === 'u_grace')?.role).toBe('viewer'),
    )
    await eventually(() =>
      expect(app.toast.toasts.map((toast) => toast.message)).toContain(
        'Grace Hopper ahora tiene el rol «Solo lectura».',
      ),
    )
  })

  it('nadie puede cambiarse el propio rol: el selector de «Vos» está deshabilitado', async () => {
    const app = await bootSignedIn('ada@taskflow.dev', '/team')
    const label = await eventually(() => {
      const found = findByText<HTMLLabelElement>(app.host, 'label', 'Rol de Ada Lovelace')
      if (!found) throw new Error('Todavía no se cargó el equipo')
      return found
    })

    const own = requireElement<HTMLSelectElement>(app.host, `[id="${label.htmlFor}"]`)

    expect(own.disabled).toBe(true)
  })
})

describe('Tablero', () => {
  it('mover con el botón es optimista, queda guardado, se anuncia y no pierde el foco', async () => {
    const app = await openLaunchBoard()
    expect(columnOf(app, 't_launch_1')).toBe('Por hacer')

    moveButton(app, 't_launch_1', 'right').click()

    await eventually(() => expect(columnOf(app, 't_launch_1')).toBe('En curso'))
    await eventually(() =>
      expect(
        app.api.db.columns.find((column) => column.id === 'c_launch_doing')?.taskIds,
      ).toContain('t_launch_1'),
    )
    await eventually(() => expect(text(app)).toContain('ahora está en «En curso»'))

    // La tarjeta se volvió a crear en otra columna: el foco tiene que seguir en su botón «siguiente».
    const focused = document.activeElement
    expect(focused).toBeInstanceOf(HTMLElement)
    expect((focused as HTMLElement).dataset.move).toBe('right')
    expect(focused?.closest('[data-task-id]')?.getAttribute('data-task-id')).toBe('t_launch_1')
  })

  it('si el servidor falla, la tarjeta vuelve a su columna y se avisa con un error', async () => {
    const app = await openLaunchBoard()
    app.api.controls.update({ failWrites: true })

    moveButton(app, 't_launch_1', 'right').click()

    await eventually(() =>
      expect(app.toast.toasts.some((toast) => toast.kind === 'error')).toBe(true),
    )
    await eventually(() => expect(document.body.textContent).toContain('volvió a su lugar'))
    expect(columnOf(app, 't_launch_1')).toBe('Por hacer')
    expect(app.api.db.columns.find((column) => column.id === 'c_launch_todo')?.taskIds).toContain(
      't_launch_1',
    )
  })

  it('arrastrar una tarjeta y soltarla sobre otra columna la mueve y queda guardado', async () => {
    const app = await openLaunchBoard()
    const done = findByText(app.host, 'h2', 'Hecho')?.closest('section.column')
    if (!done) throw new Error('No se encontró la columna «Hecho»')

    // jsdom no trae DragEvent ni layout: con eventos de mouse se recorre el mismo camino.
    const dragEvent = (type: string, init: MouseEventInit = {}) =>
      new MouseEvent(type, { bubbles: true, cancelable: true, ...init })
    requireElement(app.host, cardSelector('t_launch_1')).dispatchEvent(dragEvent('dragstart'))
    done.dispatchEvent(dragEvent('dragover', { clientY: 10 }))
    done.dispatchEvent(dragEvent('drop'))

    await eventually(() => expect(columnOf(app, 't_launch_1')).toBe('Hecho'))
    await eventually(() =>
      expect(app.api.db.columns.find((column) => column.id === 'c_launch_done')?.taskIds).toEqual([
        't_launch_7',
        't_launch_8',
        't_launch_1',
      ]),
    )
  })

  it('agregar una tarjeta desde la columna la crea en el servidor y la muestra', async () => {
    const app = await openLaunchBoard()
    const column = requireElement(app.host, 'section.column') // la primera: «Por hacer»

    requireElement<HTMLButtonElement>(column, 'button.quick-add__open').click()
    const input = await eventually(() =>
      requireElement<HTMLInputElement>(column, '.quick-add__form input'),
    )
    typeInto(input, 'Tarjeta creada desde el test')
    submit(requireElement<HTMLFormElement>(column, '.quick-add__form'))

    await eventually(() =>
      expect(app.api.db.tasks.some((task) => task.title === 'Tarjeta creada desde el test')).toBe(
        true,
      ),
    )
    await eventually(() =>
      expect(findByText(column, 'a[data-task-link]', 'Tarjeta creada desde el test')).toBeDefined(),
    )
  })

  it('el formulario de nueva tarjeta se cierra al tocar afuera solo si está vacío', async () => {
    const app = await openLaunchBoard()
    const column = requireElement(app.host, 'section.column')
    requireElement<HTMLButtonElement>(column, 'button.quick-add__open').click()
    const input = await eventually(() =>
      requireElement<HTMLInputElement>(column, '.quick-add__form input'),
    )
    const tapOutside = () =>
      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))

    typeInto(input, 'Borrador sin enviar')
    tapOutside()
    await nextTick()
    expect(column.querySelector('.quick-add__form')).not.toBeNull() // no se pierde lo escrito

    typeInto(input, '')
    tapOutside()
    await eventually(() => expect(column.querySelector('.quick-add__form')).toBeNull())
  })

  it('los filtros viven en la URL y, mientras están activos, no se puede reordenar', async () => {
    const app = await openLaunchBoard()
    expect(app.host.querySelectorAll(cardSelector('t_launch_1'))).toHaveLength(1)

    typeInto(requireElement<HTMLInputElement>(app.host, 'input[type="search"]'), 'checklist')

    await eventually(() => expect(app.router.currentRoute.value.query.q).toBe('checklist'))
    await eventually(() => expect(app.host.querySelectorAll('[data-task-id]')).toHaveLength(1))
    expect(requireElement(app.host, '[data-task-id]').getAttribute('data-task-id')).toBe(
      't_launch_3',
    )
    expect(app.host.querySelectorAll('[data-move]')).toHaveLength(0)
    expect(text(app)).toContain('Con filtros activos no se pueden mover tarjetas')

    const clear = findByText<HTMLButtonElement>(app.host, 'button', 'Quitar filtros')
    if (!clear) throw new Error('Falta el botón «Quitar filtros»')
    clear.click()

    await eventually(() => expect(app.router.currentRoute.value.query.q).toBeUndefined())
    await eventually(() => expect(app.host.querySelectorAll('[data-task-id]')).toHaveLength(8))
    expect(app.host.querySelectorAll('[data-move]').length).toBeGreaterThan(0)
  })

  it('el detalle de una tarjeta es una ruta modal: se abre con su enlace y se cierra con Escape', async () => {
    const app = await openLaunchBoard()

    requireElement<HTMLAnchorElement>(
      app.host,
      `${cardSelector('t_launch_2')} a[data-task-link]`,
    ).click()

    await eventually(() => expect(routeName(app)).toBe('board-task'))
    await eventually(() =>
      expect(dialog().textContent).toContain('Redactar las notas de la versión'),
    )
    expect(app.host.querySelector(cardSelector('t_launch_2'))).not.toBeNull() // el tablero sigue detrás

    pressEscapeInDialog()

    await eventually(() => expect(routeName(app)).toBe('board'))
    await eventually(() => expect(document.body.querySelector('[role="dialog"]')).toBeNull())
  })

  it('salir de una tarjeta con cambios sin guardar pide confirmación y permite quedarse', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const app = await openLaunchBoard()
    requireElement<HTMLAnchorElement>(
      app.host,
      `${cardSelector('t_launch_2')} a[data-task-link]`,
    ).click()
    const title = await eventually(() =>
      requireElement<HTMLInputElement>(document.body, '[role="dialog"] input[data-autofocus]'),
    )

    typeInto(title, 'Un título distinto')
    pressEscapeInDialog()

    await eventually(() =>
      expect(confirm).toHaveBeenCalledWith('Tenés cambios sin guardar. ¿Querés descartarlos?'),
    )
    expect(routeName(app)).toBe('board-task') // la persona eligió quedarse

    confirm.mockReturnValue(true)
    pressEscapeInDialog()

    await eventually(() => expect(routeName(app)).toBe('board'))
  })

  it('un tablero que no existe muestra un estado claro en vez de romper', async () => {
    const app = await bootSignedIn('ada@taskflow.dev', '/boards/b_no_existe')

    await eventually(() => expect(text(app)).toContain('Este tablero no existe'))
  })

  it('crear un tablero desde el modal lo guarda en el servidor y navega a él', async () => {
    const app = await bootSignedIn('grace@taskflow.dev', '/boards')
    const open = await eventually(() => {
      const found = findByText<HTMLButtonElement>(app.host, 'button', 'Nuevo tablero')
      if (!found) throw new Error('Todavía no se dibujó el botón')
      return found
    })

    open.click()
    const name = await eventually(() =>
      requireElement<HTMLInputElement>(document.body, '#create-board-form input[data-autofocus]'),
    )
    typeInto(name, 'Marketing')
    submit(requireElement<HTMLFormElement>(document.body, '#create-board-form'))

    await eventually(() => expect(routeName(app)).toBe('board'))
    expect(app.api.db.boards.some((board) => board.name === 'Marketing')).toBe(true)
    expect(app.toast.toasts.map((toast) => toast.message)).toContain('Tablero «Marketing» creado.')
  })

  it('la lista de tableros se conserva viva al visitar uno y se actualiza al volver', async () => {
    const app = await bootSignedIn('ada@taskflow.dev', '/boards')
    const link = await eventually(() =>
      requireElement<HTMLAnchorElement>(app.host, 'a[href="/boards/b_launch"]'),
    )
    expect(text(app)).toContain('8 tarjetas')

    link.click()
    await eventually(() => expect(routeName(app)).toBe('board'))
    await eventually(() => requireElement(app.host, cardSelector('t_launch_1')))

    // Mientras tanto, otra persona agrega una tarjeta a ese tablero.
    app.api.db.tasks.push(
      buildTask({ id: 't_agregada', boardId: 'b_launch', columnId: 'c_launch_todo' }),
    )
    requireElement<HTMLAnchorElement>(app.host, 'a.board__back').click()
    await eventually(() => expect(routeName(app)).toBe('boards'))

    // <KeepAlive>: el enlace es EL MISMO nodo del DOM de antes (la lista no se recreó)…
    expect(requireElement(app.host, 'a[href="/boards/b_launch"]')).toBe(link)
    // …y los datos se refrescan en segundo plano.
    await eventually(() => expect(text(app)).toContain('9 tarjetas'))
  })
})

describe('Sesión, accesibilidad y tema', () => {
  it('si la sesión vence mientras se usa la app, avisa, vuelve al login y olvida los datos', async () => {
    const app = await openLaunchBoard()
    expect(useBoardStore(app.pinia).board).not.toBeNull()

    app.api.controls.expireSessions()
    moveButton(app, 't_launch_1', 'right').click()

    await eventually(() => expect(routeName(app)).toBe('login'))
    expect(app.toast.toasts.map((toast) => toast.message)).toContain(
      'Tu sesión expiró. Iniciá sesión de nuevo.',
    )
    expect(app.router.currentRoute.value.query.redirect).toBe('/boards/b_launch')
    expect(useAuthStore(app.pinia).isAuthenticated).toBe(false)
    expect(useBoardStore(app.pinia).board).toBeNull() // nada de lo anterior queda en memoria
  })

  it('al cambiar de pantalla se anuncia el título y el foco pasa al contenido principal', async () => {
    const app = await bootSignedIn('ada@taskflow.dev', '/boards')
    await eventually(() => requireElement(app.host, 'a[href="/boards/b_launch"]'))

    await app.router.push('/settings')

    await eventually(() =>
      expect(document.activeElement).toBe(requireElement(app.host, 'main#main')),
    )
    expect(requireElement(app.host, '.shell > p.visually-hidden').textContent).toBe('Ajustes')
  })

  it('el tema elegido en Ajustes se aplica al documento y se guarda', async () => {
    const app = await bootSignedIn('ada@taskflow.dev', '/settings')
    const dark = await eventually(() =>
      requireElement<HTMLInputElement>(app.host, 'input[name="theme"][value="dark"]'),
    )

    dark.click()

    await eventually(() => expect(document.documentElement.dataset.theme).toBe('dark'))
    await eventually(() =>
      expect(JSON.parse(app.storage.getItem(config.storageKeys.ui) ?? 'null')).toEqual({
        theme: 'dark',
      }),
    )
  })
})
