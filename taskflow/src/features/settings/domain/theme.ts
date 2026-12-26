export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const

export type ThemePreference = (typeof THEME_PREFERENCES)[number]

export type ResolvedTheme = 'light' | 'dark'

export const THEME_LABELS: Readonly<Record<ThemePreference, string>> = {
  system: 'Automático (sigue a tu sistema)',
  light: 'Claro',
  dark: 'Oscuro',
}

/**
 * Tema efectivo a partir de la preferencia y de lo que pide el sistema operativo.
 * Cualquier valor desconocido (p. ej. algo viejo en localStorage) se trata como «automático».
 */
export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (preference === 'light' || preference === 'dark') return preference
  return systemPrefersDark ? 'dark' : 'light'
}
