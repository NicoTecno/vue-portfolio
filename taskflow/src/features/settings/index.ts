/*
 * API pública de la feature `settings`. Las demás capas importan SOLO desde acá.
 */
export { useThemeSync } from './composables/useThemeSync'
export { settingsRoutes } from './routes'
export { useSettingsStore } from './stores/useSettingsStore'
