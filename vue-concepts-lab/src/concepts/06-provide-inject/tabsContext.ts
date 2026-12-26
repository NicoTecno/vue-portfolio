import { inject, type InjectionKey, type Ref } from 'vue'

export interface TabsContext {
  /** Solo lectura para los consumidores: únicamente `select` modifica el estado. */
  activeId: Readonly<Ref<string>>
  select: (id: string) => void
  /** Prefijo estable (useId) para enlazar tab ↔ panel con atributos aria. */
  baseId: string
}

export const tabsKey: InjectionKey<TabsContext> = Symbol('tabs')

export function useTabsContext(consumer: string): TabsContext {
  const context = inject(tabsKey, null)
  if (!context) {
    throw new Error(`<${consumer}> debe renderizarse dentro de <AppTabs>`)
  }
  return context
}

export const tabDomId = (baseId: string, id: string) => `${baseId}-tab-${id}`
export const panelDomId = (baseId: string, id: string) => `${baseId}-panel-${id}`
