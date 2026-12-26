import { defineComponent, h, markRaw, type Component } from 'vue'

const makeView = (name: string, emoji: string, text: string): Component =>
  // markRaw: este objeto de opciones jamás debe convertirse en reactivo.
  markRaw(
    defineComponent({
      name,
      setup: () => () =>
        h('div', { class: 'panel' }, [
          h('strong', `${emoji} ${name}`),
          h('p', { class: 'muted' }, text),
        ]),
    }),
  )

export interface ViewEntry {
  key: string
  label: string
  component: Component
}

/** Registro de vistas: el componente activo se elige por clave en runtime. */
export const views: readonly ViewEntry[] = [
  {
    key: 'summary',
    label: 'Resumen',
    component: makeView('SummaryView', '📋', 'Vista de resumen.'),
  },
  { key: 'chart', label: 'Gráfico', component: makeView('ChartView', '📈', 'Vista de gráfico.') },
  { key: 'table', label: 'Tabla', component: makeView('TableView', '🧮', 'Vista de tabla.') },
]

export function findView(key: string): Component | undefined {
  return views.find((view) => view.key === key)?.component
}
