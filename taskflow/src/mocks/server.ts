import { reactive } from 'vue'
import { config } from '@/core/config'
import type { SimulatedBackend, SimulationControls, SimulationState } from '@/core/simulation'
import { createJsonStorage } from '@/core/storage'
import { can, type Permission } from '@/features/auth/domain/permissions'
import { ROLES, type User } from '@/features/auth/domain/types'
import { moveTask, removeTask } from '@/features/boards/domain/columns'
import {
  isTaskPriority,
  type Board,
  type BoardDetail,
  type BoardSummary,
  type Column,
  type Task,
} from '@/features/boards/domain/types'
import { uid } from '@/shared/utils/id'
import { loadDb, saveDb } from './db'
import { createSeedDb } from './seed'
import type { DbUser, MockDb } from './types'

/*
 * Backend simulado: un «servidor» completo dentro del navegador.
 *
 * Expone la misma interfaz que `fetch`, así el cliente HTTP real (`core/http`) funciona igual contra
 * este servidor que contra una API de verdad: URLs, métodos, headers, status codes, JSON y errores.
 * Cambiar de backend es cambiar la función `fetchImpl` que recibe el cliente.
 *
 * Qué simula: autenticación con tokens, permisos por rol, validación, persistencia (localStorage),
 * latencia, caídas de escritura, falta de red y sesiones vencidas.
 */

const ORIGIN = 'http://mock.local'
const DEFAULT_COLUMN_TITLES = ['Por hacer', 'En curso', 'Hecho'] as const

export interface MockApiOptions {
  /** Dónde se persiste la base simulada. Por defecto, `localStorage`. */
  storage?: Storage
  /** Prefijo de la API. Por defecto, el de la configuración de la app. */
  baseUrl?: string
  /** Latencia artificial por request (ms). Con `0` no se usan timers. Por defecto, 400. */
  latencyMs?: number
  failWrites?: boolean
  offline?: boolean
  /** Reloj inyectable: timestamps y datos iniciales. */
  now?: () => Date
}

export interface MockApi extends SimulatedBackend {
  /** La «base de datos» en este momento: pensada para tests y depuración. */
  readonly db: MockDb
}

/* ───────────────────────── Errores y respuestas ───────────────────────── */

class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

const unauthenticated = () =>
  new ApiError(401, 'UNAUTHENTICATED', 'Tu sesión expiró. Iniciá sesión nuevamente.')
const notFound = (what: string) => new ApiError(404, 'NOT_FOUND', `${what} no existe.`)
const validation = (details: Record<string, string>) =>
  new ApiError(422, 'VALIDATION', 'Hay datos inválidos.', details)

interface Reply {
  status: number
  body?: unknown
}

const ok = (body: unknown): Reply => ({ status: 200, body })
const created = (body: unknown): Reply => ({ status: 201, body })
const noContent = (): Reply => ({ status: 204 })

function toResponse(reply: Reply): Response {
  if (reply.status === 204) return new Response(null, { status: 204 })
  return respond(reply.status, reply.body)
}

function respond(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/* ───────────────────────── Utilidades ───────────────────────── */

function abortError(): DOMException {
  return new DOMException('The operation was aborted.', 'AbortError')
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve()

  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer)
      reject(abortError())
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function readBody(body: RequestInit['body']): unknown {
  if (body === undefined || body === null) return undefined
  if (typeof body !== 'string')
    throw new ApiError(400, 'BAD_REQUEST', 'El servidor simulado solo acepta JSON.')

  try {
    return JSON.parse(body)
  } catch {
    throw new ApiError(400, 'BAD_REQUEST', 'El cuerpo de la request no es JSON válido.')
  }
}

function toPublicUser(user: DbUser): User {
  return { id: user.id, name: user.name, email: user.email, role: user.role }
}

/* ───────────────────────── Contexto y rutas ───────────────────────── */

interface Context {
  db: MockDb
  /** Segmentos `:param` de la URL, ya decodificados. */
  params: string[]
  body: unknown
  user: DbUser | null
  token: string | null
  now: Date
}

type Handler = (ctx: Context) => Reply

interface RouteDefinition {
  method: string
  pattern: RegExp
  isPublic: boolean
  permission?: Permission
  handler: Handler
}

function route(
  method: string,
  path: string,
  options: { isPublic?: boolean; permission?: Permission },
  handler: Handler,
): RouteDefinition {
  return {
    method,
    pattern: new RegExp(`^${path.replace(/:\w+/g, '([^/]+)')}$`),
    isPublic: options.isPublic ?? false,
    permission: options.permission,
    handler,
  }
}

const param = (ctx: Context, position: number): string => ctx.params[position] ?? ''

function currentUser(ctx: Context): DbUser {
  if (!ctx.user) throw unauthenticated()
  return ctx.user
}

function findBoard(db: MockDb, id: string): Board {
  const board = db.boards.find((candidate) => candidate.id === id)
  if (!board) throw notFound('El tablero')
  return board
}

function findTask(db: MockDb, id: string): Task {
  const task = db.tasks.find((candidate) => candidate.id === id)
  if (!task) throw notFound('La tarjeta')
  return task
}

const columnsOf = (db: MockDb, boardId: string): Column[] =>
  db.columns.filter((column) => column.boardId === boardId)

/** Reemplaza en la base las columnas que cambiaron (las funciones de dominio devuelven copias). */
function applyColumns(db: MockDb, updated: readonly Column[]): void {
  db.columns = db.columns.map(
    (column) => updated.find((candidate) => candidate.id === column.id) ?? column,
  )
}

function summarize(db: MockDb, board: Board): BoardSummary {
  return { ...board, taskCount: db.tasks.filter((task) => task.boardId === board.id).length }
}

type TaskFields = Partial<
  Pick<Task, 'title' | 'description' | 'priority' | 'assigneeId' | 'dueDate'>
>

/** Valida y normaliza los campos editables de una tarjeta. Junta TODOS los errores, no solo el primero. */
function readTaskFields(body: unknown, db: MockDb, requireTitle: boolean): TaskFields {
  const input = asRecord(body)
  const errors: Record<string, string> = {}
  const fields: TaskFields = {}

  if ('title' in input || requireTitle) {
    const title = typeof input.title === 'string' ? input.title.trim() : ''
    if (title.length < 1 || title.length > 120) {
      errors.title = 'El título es obligatorio (máximo 120 caracteres).'
    } else {
      fields.title = title
    }
  }

  if ('description' in input) {
    if (typeof input.description !== 'string' || input.description.length > 2000) {
      errors.description = 'La descripción debe ser texto de hasta 2000 caracteres.'
    } else {
      fields.description = input.description.trim()
    }
  }

  if ('priority' in input) {
    if (isTaskPriority(input.priority)) fields.priority = input.priority
    else errors.priority = 'La prioridad no es válida.'
  }

  if ('assigneeId' in input) {
    const value = input.assigneeId
    if (value === null) fields.assigneeId = null
    else if (typeof value === 'string' && db.users.some((user) => user.id === value))
      fields.assigneeId = value
    else errors.assigneeId = 'La persona asignada no existe.'
  }

  if ('dueDate' in input) {
    const value = input.dueDate
    if (value === null) fields.dueDate = null
    else if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) fields.dueDate = value
    else errors.dueDate = 'La fecha debe tener formato AAAA-MM-DD.'
  }

  if (Object.keys(errors).length > 0) throw validation(errors)
  return fields
}

/* ───────────────────────── Handlers ───────────────────────── */

function login(ctx: Context): Reply {
  const body = asRecord(ctx.body)
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''

  const details: Record<string, string> = {}
  if (!email) details.email = 'Ingresá tu email.'
  if (!password) details.password = 'Ingresá tu contraseña.'
  if (Object.keys(details).length > 0) throw validation(details)

  const user = ctx.db.users.find(
    (candidate) => candidate.email.toLowerCase() === email && candidate.password === password,
  )
  if (!user) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email o contraseña incorrectos.')

  const token = `tok_${uid()}`
  ctx.db.sessions[token] = user.id
  return ok({ token, user: toPublicUser(user) })
}

function logout(ctx: Context): Reply {
  if (ctx.token) delete ctx.db.sessions[ctx.token]
  return noContent()
}

const me: Handler = (ctx) => ok(toPublicUser(currentUser(ctx)))

const listUsers: Handler = (ctx) => ok(ctx.db.users.map(toPublicUser))

function updateUser(ctx: Context): Reply {
  const target = ctx.db.users.find((candidate) => candidate.id === param(ctx, 0))
  if (!target) throw notFound('La persona')

  const role = asRecord(ctx.body).role
  if (typeof role !== 'string' || !(ROLES as readonly string[]).includes(role)) {
    throw validation({ role: 'El rol no es válido.' })
  }
  if (target.id === currentUser(ctx).id) {
    throw new ApiError(409, 'SELF_ROLE_CHANGE', 'No podés cambiar tu propio rol.')
  }

  target.role = role as DbUser['role']
  return ok(toPublicUser(target))
}

const listBoards: Handler = (ctx) =>
  ok(
    [...ctx.db.boards]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((board) => summarize(ctx.db, board)),
  )

function createBoard(ctx: Context): Reply {
  const body = asRecord(ctx.body)
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const description = typeof body.description === 'string' ? body.description.trim() : ''

  const details: Record<string, string> = {}
  if (name.length < 3 || name.length > 60)
    details.name = 'El nombre debe tener entre 3 y 60 caracteres.'
  if (description.length > 300) details.description = 'La descripción admite hasta 300 caracteres.'
  if (Object.keys(details).length > 0) throw validation(details)

  const board: Board = {
    id: `b_${uid()}`,
    name,
    description,
    ownerId: currentUser(ctx).id,
    createdAt: ctx.now.toISOString(),
  }
  ctx.db.boards.push(board)
  for (const title of DEFAULT_COLUMN_TITLES) {
    ctx.db.columns.push({ id: `c_${uid()}`, boardId: board.id, title, taskIds: [] })
  }

  return created(summarize(ctx.db, board))
}

function getBoard(ctx: Context): Reply {
  const board = findBoard(ctx.db, param(ctx, 0))
  const detail: BoardDetail = {
    board,
    columns: columnsOf(ctx.db, board.id),
    tasks: ctx.db.tasks.filter((task) => task.boardId === board.id),
  }
  return ok(detail)
}

function deleteBoard(ctx: Context): Reply {
  const board = findBoard(ctx.db, param(ctx, 0))
  ctx.db.boards = ctx.db.boards.filter((candidate) => candidate.id !== board.id)
  ctx.db.columns = ctx.db.columns.filter((column) => column.boardId !== board.id)
  ctx.db.tasks = ctx.db.tasks.filter((task) => task.boardId !== board.id)
  return noContent()
}

function createTask(ctx: Context): Reply {
  const board = findBoard(ctx.db, param(ctx, 0))
  const columnId = asRecord(ctx.body).columnId
  const column = columnsOf(ctx.db, board.id).find((candidate) => candidate.id === columnId)
  if (!column) throw validation({ columnId: 'La columna no pertenece a este tablero.' })

  const fields = readTaskFields(ctx.body, ctx.db, true)
  const timestamp = ctx.now.toISOString()
  const task: Task = {
    id: `t_${uid()}`,
    boardId: board.id,
    columnId: column.id,
    title: fields.title ?? '',
    description: fields.description ?? '',
    priority: fields.priority ?? 'medium',
    assigneeId: fields.assigneeId ?? null,
    dueDate: fields.dueDate ?? null,
    createdAt: timestamp,
    updatedAt: timestamp,
  }

  ctx.db.tasks.push(task)
  column.taskIds = [...column.taskIds, task.id]
  return created(task)
}

function updateTask(ctx: Context): Reply {
  const task = findTask(ctx.db, param(ctx, 0))
  Object.assign(task, readTaskFields(ctx.body, ctx.db, false), { updatedAt: ctx.now.toISOString() })
  return ok(task)
}

function moveTaskHandler(ctx: Context): Reply {
  const task = findTask(ctx.db, param(ctx, 0))
  const body = asRecord(ctx.body)
  const columnId = typeof body.columnId === 'string' ? body.columnId : ''
  const index = typeof body.index === 'number' ? body.index : Number.NaN
  const boardColumns = columnsOf(ctx.db, task.boardId)

  const details: Record<string, string> = {}
  if (!boardColumns.some((column) => column.id === columnId)) {
    details.columnId = 'La columna no pertenece a este tablero.'
  }
  if (!Number.isInteger(index) || index < 0) {
    details.index = 'La posición debe ser un entero mayor o igual a 0.'
  }
  if (Object.keys(details).length > 0) throw validation(details)

  applyColumns(ctx.db, moveTask(boardColumns, task.id, columnId, index))
  task.columnId = columnId
  task.updatedAt = ctx.now.toISOString()
  return ok(task)
}

function deleteTask(ctx: Context): Reply {
  const task = findTask(ctx.db, param(ctx, 0))
  applyColumns(ctx.db, removeTask(columnsOf(ctx.db, task.boardId), task.id))
  ctx.db.tasks = ctx.db.tasks.filter((candidate) => candidate.id !== task.id)
  return noContent()
}

const ROUTES: readonly RouteDefinition[] = [
  route('POST', '/auth/login', { isPublic: true }, login),
  route('POST', '/auth/logout', {}, logout),
  route('GET', '/auth/me', {}, me),
  route('GET', '/users', {}, listUsers),
  route('PATCH', '/users/:id', { permission: 'team:manage' }, updateUser),
  route('GET', '/boards', {}, listBoards),
  route('POST', '/boards', { permission: 'board:create' }, createBoard),
  route('GET', '/boards/:id', {}, getBoard),
  route('DELETE', '/boards/:id', { permission: 'board:delete' }, deleteBoard),
  route('POST', '/boards/:id/tasks', { permission: 'task:write' }, createTask),
  route('PATCH', '/tasks/:id', { permission: 'task:write' }, updateTask),
  route('POST', '/tasks/:id/move', { permission: 'task:write' }, moveTaskHandler),
  route('DELETE', '/tasks/:id', { permission: 'task:write' }, deleteTask),
]

function matchRoute(
  method: string,
  path: string,
): { route: RouteDefinition; params: string[] } | null {
  for (const candidate of ROUTES) {
    if (candidate.method !== method) continue
    const match = candidate.pattern.exec(path)
    if (match) return { route: candidate, params: match.slice(1).map(decodeURIComponent) }
  }
  return null
}

/* ───────────────────────── El servidor ───────────────────────── */

export function createMockApi(options: MockApiOptions = {}): MockApi {
  const storage = createJsonStorage(options.storage)
  const now = options.now ?? (() => new Date())
  const basePath = new URL(options.baseUrl ?? config.apiBaseUrl, ORIGIN).pathname.replace(
    /\/+$/,
    '',
  )

  // `reactive`: la UI (Ajustes) puede mostrar y editar estos valores como estado normal de Vue.
  const state = reactive<SimulationState>({
    latencyMs: options.latencyMs ?? 400,
    failWrites: options.failWrites ?? false,
    offline: options.offline ?? false,
  })

  let db = loadDb(storage, config.storageKeys.mockDb, now())
  const persist = () => saveDb(storage, config.storageKeys.mockDb, db)

  const controls: SimulationControls = {
    state,
    update(patch) {
      Object.assign(state, patch)
    },
    resetData() {
      const { sessions } = db
      db = createSeedDb(now())
      db.sessions = sessions
      persist()
    },
    expireSessions() {
      db.sessions = {}
      persist()
    },
  }

  function authenticate(headers: Headers): { user: DbUser | null; token: string | null } {
    const header = headers.get('Authorization')
    const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : null
    const userId = token ? db.sessions[token] : undefined
    const user = userId ? (db.users.find((candidate) => candidate.id === userId) ?? null) : null
    return { user, token }
  }

  async function mockFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
    const signal = init.signal ?? undefined
    if (signal?.aborted) throw abortError()

    await sleep(state.latencyMs, signal)
    if (state.offline) throw new TypeError('Failed to fetch')

    const url = new URL(
      typeof input === 'string' ? input : 'url' in input ? input.url : input.href,
      ORIGIN,
    )
    const method = (init.method ?? 'GET').toUpperCase()
    const path = url.pathname.startsWith(basePath)
      ? url.pathname.slice(basePath.length) || '/'
      : url.pathname
    const isWrite = method !== 'GET'

    if (state.failWrites && isWrite && !path.startsWith('/auth/')) {
      return respond(500, { message: 'Error simulado del servidor.', code: 'SIMULATED_FAILURE' })
    }

    try {
      const match = matchRoute(method, path)
      if (!match) throw new ApiError(404, 'NOT_FOUND', 'La ruta no existe.')

      const { user, token } = authenticate(new Headers(init.headers))
      if (!match.route.isPublic) {
        if (!user) throw unauthenticated()
        if (match.route.permission && !can(user.role, match.route.permission)) {
          throw new ApiError(403, 'FORBIDDEN', 'No tenés permisos para realizar esta acción.')
        }
      }

      const reply = match.route.handler({
        db,
        params: match.params,
        body: readBody(init.body),
        user,
        token,
        now: now(),
      })
      if (isWrite) persist()
      return toResponse(reply)
    } catch (error) {
      if (error instanceof ApiError) {
        return respond(error.status, {
          message: error.message,
          code: error.code,
          details: error.details,
        })
      }
      // Un error que no es de la API es un bug del simulador: que se vea en consola.
      console.error('[mock-api]', error)
      return respond(500, {
        message: 'Error interno del servidor simulado.',
        code: 'MOCK_INTERNAL',
      })
    }
  }

  return {
    fetch: mockFetch,
    controls,
    get db() {
      return db
    },
  }
}
