const env = import.meta.env

/** Configuración de la app. Única puerta de entrada a `import.meta.env`. */
export const config = {
  apiBaseUrl: env.VITE_API_BASE_URL ?? '/api',
  /** Los mocks están activos salvo que se pida lo contrario: la demo funciona sin backend. */
  enableMocks: env.VITE_ENABLE_MOCKS !== 'false',
  storageKeys: {
    session: 'taskflow:session',
    ui: 'taskflow:ui',
    mockDb: 'taskflow:mock-db',
  },
} as const
