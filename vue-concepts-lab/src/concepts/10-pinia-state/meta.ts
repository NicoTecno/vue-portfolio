import { defineConcept } from '@/shell/types'

export default defineConcept({
  id: 'pinia-state',
  order: 10,
  title: 'Estado global con Pinia',
  summary:
    'Dos estilos de store (options y setup), composición entre stores, storeToRefs y observación con $onAction / $subscribe.',
  level: 'intermedio',
  vueApis: ['defineStore', 'storeToRefs', '$onAction', '$subscribe', '$reset', 'setActivePinia'],
  takeaways: [
    'Un store es un composable singleton: state (ref), getters (computed) y actions (funciones).',
    'El estilo setup es el más flexible y se compone con otros stores; el estilo options es más compacto y trae $reset.',
    'storeToRefs extrae state y getters como refs sin perder reactividad; las actions se desestructuran directo.',
    '$onAction y $subscribe permiten observar (logging, persistencia, analytics) sin tocar los componentes.',
  ],
  pitfalls: [
    'Desestructurar el store directamente: copia los valores y los pierde de vista (usá storeToRefs).',
    'Llamar $reset() en un setup store: no existe, hay que escribir tu propia acción de reinicio.',
    'Usar un store fuera de setup antes de instalar Pinia: falla con "getActivePinia() was called but there was no active Pinia".',
  ],
  docs: 'https://pinia.vuejs.org/core-concepts/',
})
