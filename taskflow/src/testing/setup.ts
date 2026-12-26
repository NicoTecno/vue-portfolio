import { afterEach } from 'vitest'
import { setHttpClient } from '@/core/http'

// jsdom no implementa `window.scrollTo` y avisa por consola cada vez que el router lo usa.
Object.defineProperty(window, 'scrollTo', { value: () => {}, writable: true })

// Higiene entre tests: ningún estado global ni nodo teleportado se filtra al siguiente.
afterEach(() => {
  window.localStorage.clear()
  document.body.innerHTML = ''
  document.body.style.overflow = ''
  setHttpClient(undefined)
})
