import { defineConcept } from '@/shell/types'

export default defineConcept({
  id: 'lifecycle',
  order: 2,
  title: 'Ciclo de vida y limpieza',
  summary:
    'Hooks de montaje, actualización y desmontaje, template refs con useTemplateRef y KeepAlive. Todo recurso creado se limpia al desmontar.',
  level: 'basico',
  vueApis: [
    'onBeforeMount',
    'onMounted',
    'onUpdated',
    'onBeforeUnmount',
    'onUnmounted',
    'onActivated',
    'useTemplateRef',
    'KeepAlive',
  ],
  takeaways: [
    'El DOM recién existe en onMounted: antes no hay elementos ni template refs resueltos.',
    'Todo lo que abrís en onMounted (timers, listeners, sockets) se cierra en onUnmounted.',
    'KeepAlive no desmonta: cambia el ciclo a onDeactivated / onActivated y conserva el estado.',
    'useTemplateRef (3.5) liga el ref por nombre de string y evita colisiones con variables del setup.',
  ],
  pitfalls: [
    'Olvidar clearInterval o removeEventListener: el componente se va pero el recurso sigue vivo (memory leak).',
    'Usar onUpdated para sincronizar estado: provoca bucles; para reaccionar a datos usá watch.',
    'Asumir que onMounted del padre corre antes que el de los hijos: los hijos montan primero.',
  ],
  docs: 'https://vuejs.org/guide/essentials/lifecycle.html',
})
