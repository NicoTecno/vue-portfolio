export interface User {
  id: number
  name: string
  role: string
}

const USERS: readonly User[] = [
  { id: 1, name: 'Ada Lovelace', role: 'Matemática' },
  { id: 2, name: 'Grace Hopper', role: 'Almirante e ingeniera' },
  { id: 3, name: 'Margaret Hamilton', role: 'Ingeniera de software' },
]

export const userIds = USERS.map((user) => user.id)

export interface FetchOptions {
  latencyMs?: number
  /** Fuerza un error, para poder ver el error boundary en acción. */
  fail?: boolean
}

export async function fetchUser(
  id: number,
  { latencyMs = 700, fail = false }: FetchOptions = {},
): Promise<User> {
  await new Promise((resolve) => setTimeout(resolve, latencyMs))

  if (fail) throw new Error(`No se pudo cargar el usuario ${id} (error simulado)`)

  const user = USERS.find((candidate) => candidate.id === id)
  if (!user) throw new Error(`El usuario ${id} no existe`)
  return user
}
