import { DEMO_ACCOUNTS } from '@/features/auth/domain/demoAccounts'
import type { Board, Column, Task } from '@/features/boards/domain/types'
import { toIsoDate } from '@/shared/utils/date'
import { DB_VERSION, type MockDb } from './types'

/** Datos iniciales. Las fechas son relativas a `now` para que la demo siempre tenga vencidas y próximas. */
export function createSeedDb(now: Date = new Date()): MockDb {
  const day = (offset: number) =>
    toIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset))
  const stamp = (offsetDays: number) =>
    new Date(now.getTime() + offsetDays * 86_400_000).toISOString()

  const task = (
    id: string,
    boardId: string,
    columnId: string,
    title: string,
    extra: Partial<Task> = {},
  ): Task => ({
    id,
    boardId,
    columnId,
    title,
    description: '',
    priority: 'medium',
    assigneeId: null,
    dueDate: null,
    createdAt: stamp(-14),
    updatedAt: stamp(-14),
    ...extra,
  })

  const column = (id: string, boardId: string, title: string, taskIds: string[]): Column => ({
    id,
    boardId,
    title,
    taskIds,
  })

  const boards: Board[] = [
    {
      id: 'b_launch',
      name: 'Lanzamiento v2',
      description: 'Todo lo necesario para salir a producción.',
      ownerId: 'u_ada',
      createdAt: stamp(-5),
    },
    {
      id: 'b_roadmap',
      name: 'Roadmap Q1',
      description: 'Ideas y prioridades del próximo trimestre.',
      ownerId: 'u_grace',
      createdAt: stamp(-20),
    },
  ]

  const columns: Column[] = [
    column('c_launch_todo', 'b_launch', 'Por hacer', ['t_launch_1', 't_launch_2', 't_launch_3']),
    column('c_launch_doing', 'b_launch', 'En curso', ['t_launch_4', 't_launch_5']),
    column('c_launch_review', 'b_launch', 'En revisión', ['t_launch_6']),
    column('c_launch_done', 'b_launch', 'Hecho', ['t_launch_7', 't_launch_8']),
    column('c_roadmap_ideas', 'b_roadmap', 'Ideas', ['t_roadmap_1', 't_roadmap_2']),
    column('c_roadmap_next', 'b_roadmap', 'Próximo', ['t_roadmap_3']),
    column('c_roadmap_done', 'b_roadmap', 'Hecho', ['t_roadmap_4']),
  ]

  const tasks: Task[] = [
    task('t_launch_1', 'b_launch', 'c_launch_todo', 'Definir el alcance del lanzamiento', {
      priority: 'high',
      assigneeId: 'u_grace',
      dueDate: day(3),
      description: 'Acordar qué entra y qué queda fuera de la v2.',
    }),
    task('t_launch_2', 'b_launch', 'c_launch_todo', 'Redactar las notas de la versión', {
      dueDate: day(7),
    }),
    task('t_launch_3', 'b_launch', 'c_launch_todo', 'Preparar el checklist de QA', {
      assigneeId: 'u_grace',
      dueDate: day(5),
    }),
    task('t_launch_4', 'b_launch', 'c_launch_doing', 'Migrar el login al nuevo cliente HTTP', {
      priority: 'high',
      assigneeId: 'u_ada',
      dueDate: day(1),
    }),
    task('t_launch_5', 'b_launch', 'c_launch_doing', 'Documentar la API pública', {
      priority: 'low',
      assigneeId: 'u_grace',
    }),
    task('t_launch_6', 'b_launch', 'c_launch_review', 'Auditoría de accesibilidad', {
      priority: 'high',
      assigneeId: 'u_alan',
      dueDate: day(-2),
      description: 'Revisar contraste, foco y navegación por teclado.',
    }),
    task('t_launch_7', 'b_launch', 'c_launch_done', 'Configurar el pipeline de CI', {
      assigneeId: 'u_ada',
      dueDate: day(-10),
    }),
    task('t_launch_8', 'b_launch', 'c_launch_done', 'Diseñar el sistema de tokens de diseño', {
      priority: 'low',
      assigneeId: 'u_grace',
      dueDate: day(-12),
    }),
    task('t_roadmap_1', 'b_roadmap', 'c_roadmap_ideas', 'Modo offline con cola de sincronización', {
      priority: 'high',
    }),
    task('t_roadmap_2', 'b_roadmap', 'c_roadmap_ideas', 'Etiquetas por tarjeta', {
      priority: 'low',
    }),
    task('t_roadmap_3', 'b_roadmap', 'c_roadmap_next', 'Notificaciones por email', {
      assigneeId: 'u_ada',
      dueDate: day(14),
    }),
    task('t_roadmap_4', 'b_roadmap', 'c_roadmap_done', 'Tablero Kanban con drag & drop', {
      priority: 'high',
      assigneeId: 'u_grace',
      dueDate: day(-20),
    }),
  ]

  return {
    version: DB_VERSION,
    users: DEMO_ACCOUNTS.map((account) => ({ ...account })),
    boards,
    columns,
    tasks,
    sessions: {},
  }
}
