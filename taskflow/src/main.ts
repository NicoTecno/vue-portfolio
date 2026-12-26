import { createTaskFlowApp } from '@/app/createApp'
import '@/app/styles/tokens.css'
import '@/app/styles/base.css'
import { config } from '@/core/config'
import type { SimulatedBackend } from '@/core/simulation'

async function loadBackend(): Promise<SimulatedBackend | undefined> {
  if (!config.enableMocks) return undefined

  // Import dinámico: el servidor simulado es su propio chunk y no se descarga si se usa una API real.
  const { createMockApi } = await import('@/mocks')
  return createMockApi()
}

async function bootstrap(): Promise<void> {
  const backend = await loadBackend()
  const { app, router } = createTaskFlowApp({ backend })

  // Se espera a la navegación inicial (incluida la validación de una sesión guardada): la primera
  // pantalla que se ve ya es la correcta, sin parpadeos entre «login» y «tableros».
  await router.isReady()
  app.mount('#app')
}

bootstrap().catch((error: unknown) => {
  console.error(error)
  const root = document.getElementById('app')
  if (root)
    root.textContent = 'No pudimos iniciar la aplicación. Recargá la página para intentar de nuevo.'
})
