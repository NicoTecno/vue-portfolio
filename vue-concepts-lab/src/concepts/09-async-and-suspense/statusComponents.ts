import { defineComponent, h } from 'vue'

export const LoadingBox = defineComponent({
  name: 'LoadingBox',
  setup: () => () => h('p', { class: 'muted', role: 'status' }, 'Cargando widget…'),
})

export const ErrorBox = defineComponent({
  name: 'ErrorBox',
  setup: () => () =>
    h('p', { class: 'badge badge--danger', role: 'alert' }, 'No se pudo cargar el widget'),
})
