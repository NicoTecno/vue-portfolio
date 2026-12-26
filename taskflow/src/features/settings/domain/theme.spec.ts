import { describe, expect, it } from 'vitest'
import { resolveTheme, THEME_PREFERENCES, type ResolvedTheme, type ThemePreference } from './theme'

describe('resolveTheme', () => {
  const cases: [ThemePreference, boolean, ResolvedTheme][] = [
    ['light', true, 'light'],
    ['light', false, 'light'],
    ['dark', true, 'dark'],
    ['dark', false, 'dark'],
    ['system', true, 'dark'],
    ['system', false, 'light'],
  ]

  it.each(cases)(
    'preferencia «%s» con el sistema en oscuro=%s → %s',
    (preference, systemPrefersDark, expected) => {
      expect(resolveTheme(preference, systemPrefersDark)).toBe(expected)
    },
  )

  it('un valor desconocido (por ejemplo, algo viejo en localStorage) se trata como «automático»', () => {
    expect(resolveTheme('sepia' as ThemePreference, true)).toBe('dark')
    expect(resolveTheme('sepia' as ThemePreference, false)).toBe('light')
  })

  it('ofrece las tres preferencias, empezando por «automático»', () => {
    expect(THEME_PREFERENCES).toEqual(['system', 'light', 'dark'])
  })
})
