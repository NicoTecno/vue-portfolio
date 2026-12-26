import { inject, ref, type App, type InjectionKey, type Ref } from 'vue'

export type Messages = Record<string, string>
export type TranslateParams = Record<string, string | number>

export interface I18n {
  locale: Ref<string>
  availableLocales: readonly string[]
  t: (key: string, params?: TranslateParams) => string
}

export interface I18nOptions {
  locale: string
  fallbackLocale?: string
  messages: Record<string, Messages>
}

export const i18nKey: InjectionKey<I18n> = Symbol('i18n')

/**
 * Crea la instancia de i18n. El objeto devuelto cumple la interfaz de plugin de Vue:
 * `app.use(createI18n({ ... }))` instala todo con una sola línea.
 */
export function createI18n(options: I18nOptions): I18n & { install: (app: App) => void } {
  const locale = ref(options.locale)
  const fallback = options.fallbackLocale ?? options.locale

  function t(key: string, params: TranslateParams = {}): string {
    const template =
      options.messages[locale.value]?.[key] ?? options.messages[fallback]?.[key] ?? key

    return template.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
      name in params ? String(params[name]) : placeholder,
    )
  }

  const i18n: I18n = { locale, availableLocales: Object.keys(options.messages), t }

  return {
    ...i18n,
    install(app) {
      // 1) Forma recomendada: provide/inject + composable (tipado y testeable).
      app.provide(i18nKey, i18n)
      // 2) Azúcar para templates: `$t('clave')`. Tipado vía augmentation (abajo).
      app.config.globalProperties.$t = t
    },
  }
}

export function useI18n(): I18n {
  const i18n = inject(i18nKey, null)
  if (!i18n) {
    throw new Error('useI18n() requiere instalar el plugin: app.use(createI18n({ ... }))')
  }
  return i18n
}

declare module 'vue' {
  interface ComponentCustomProperties {
    $t: I18n['t']
  }
}
