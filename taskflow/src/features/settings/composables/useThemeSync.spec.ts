import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { withSetup } from '@/testing/withSetup'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useThemeSync } from './useThemeSync'

type ChangeListener = (event: MediaQueryListEvent) => void

/** Un `matchMedia` falso que además permite «cambiar el tema del sistema operativo» desde el test. */
function stubSystemTheme(initiallyDark: boolean) {
  const listeners = new Set<ChangeListener>()
  const query = {
    matches: initiallyDark,
    addEventListener: (_type: string, listener: ChangeListener) => {
      listeners.add(listener)
    },
    removeEventListener: (_type: string, listener: ChangeListener) => {
      listeners.delete(listener)
    },
  }
  vi.stubGlobal('matchMedia', () => query)

  return {
    listenerCount: () => listeners.size,
    setDark(dark: boolean) {
      query.matches = dark
      for (const listener of listeners) listener({ matches: dark } as MediaQueryListEvent)
    },
  }
}

let root: HTMLElement

beforeEach(() => {
  setActivePinia(createPinia())
  root = document.createElement('div') // un «<html>» de mentira: el test no toca el documento real
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useThemeSync', () => {
  it('«automático» sigue al sistema y reacciona cuando este cambia', async () => {
    const system = stubSystemTheme(false)
    const { result, app } = withSetup(() => useThemeSync(root))

    expect(root.dataset.theme).toBe('light')

    system.setDark(true)
    await nextTick()

    expect(root.dataset.theme).toBe('dark')
    expect(root.style.colorScheme).toBe('dark')
    expect(result.resolved.value).toBe('dark')
    app.unmount()
  })

  it('una preferencia explícita manda sobre lo que pida el sistema', async () => {
    const system = stubSystemTheme(true)
    const settings = useSettingsStore()
    settings.setTheme('light')
    const { app } = withSetup(() => useThemeSync(root))

    expect(root.dataset.theme).toBe('light')

    system.setDark(false)
    await nextTick()
    expect(root.dataset.theme).toBe('light')
    app.unmount()
  })

  it('cambiar la preferencia en los ajustes se refleja en el documento', async () => {
    stubSystemTheme(false)
    const settings = useSettingsStore()
    const { app } = withSetup(() => useThemeSync(root))
    expect(root.dataset.theme).toBe('light')

    settings.setTheme('dark')
    await nextTick()

    expect(root.dataset.theme).toBe('dark')
    app.unmount()
  })

  it('deja de escuchar al sistema cuando el componente se destruye', () => {
    const system = stubSystemTheme(false)
    const { app } = withSetup(() => useThemeSync(root))
    expect(system.listenerCount()).toBe(1)

    app.unmount()

    expect(system.listenerCount()).toBe(0)
  })

  it('sin matchMedia (jsdom, navegadores viejos) «automático» equivale a claro', () => {
    vi.stubGlobal('matchMedia', undefined)

    const { app } = withSetup(() => useThemeSync(root))

    expect(root.dataset.theme).toBe('light')
    app.unmount()
  })
})
