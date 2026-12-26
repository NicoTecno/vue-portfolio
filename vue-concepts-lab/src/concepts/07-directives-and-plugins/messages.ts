import type { Messages } from './i18n'

export const messages: Record<'es' | 'en', Messages> = {
  es: {
    greeting: 'Hola, {name}',
    items: 'Tenés {count} elementos pendientes',
    pluginNote: 'Esta mini-app se montó aparte e instaló el plugin con app.use().',
  },
  en: {
    greeting: 'Hello, {name}',
    items: 'You have {count} pending items',
    pluginNote: 'This mini-app was mounted separately and installed the plugin with app.use().',
  },
}
