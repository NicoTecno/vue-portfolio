import { createHttpClient, setHttpClient, type HttpClient } from '@/core/http'
import { createMemoryStorage } from '@/core/storage'
import { DEMO_ACCOUNTS } from '@/features/auth/domain/demoAccounts'
import type { Session } from '@/features/auth/domain/types'
import { createMockApi, type MockApi, type MockApiOptions } from '@/mocks'

export interface TestBackendOptions extends MockApiOptions {
  /**
   * Email de la cuenta con la que se inicia sesión de entrada (por defecto Ada, admin).
   * `null` = sin sesión.
   */
  signedInAs?: string | null
  /**
   * De dónde sale el token de cada request. Por defecto, del último `loginAs`;
   * un test de un store puede pasar `() => auth.token` para que el cliente use el token del store.
   */
  tokenSource?: () => string | null | undefined
}

export interface TestBackend {
  api: MockApi
  http: HttpClient
  /** Inicia sesión con una cuenta demo y usa su token en las próximas requests. */
  loginAs(email: string): Promise<Session>
  readonly token: string | null
}

/**
 * Backend simulado hermético para tests: storage en memoria, sin latencia y un cliente HTTP real
 * apuntando a él. También lo instala como cliente global, que es lo que usan las APIs de las features.
 */
export async function createTestBackend(options: TestBackendOptions = {}): Promise<TestBackend> {
  const { signedInAs = 'ada@taskflow.dev', tokenSource, ...apiOptions } = options

  const api = createMockApi({ storage: createMemoryStorage(), latencyMs: 0, ...apiOptions })
  let token: string | null = null
  const http = createHttpClient({
    baseUrl: '/api',
    fetchImpl: api.fetch,
    getToken: () => (tokenSource ? tokenSource() : token),
  })
  setHttpClient(http)

  async function loginAs(email: string): Promise<Session> {
    const password =
      DEMO_ACCOUNTS.find((account) => account.email === email)?.password ?? 'demo1234'
    const session = await http.post<Session>('/auth/login', { email, password })
    token = session.token
    return session
  }

  if (signedInAs) await loginAs(signedInAs)

  return {
    api,
    http,
    loginAs,
    get token() {
      return token
    },
  }
}
