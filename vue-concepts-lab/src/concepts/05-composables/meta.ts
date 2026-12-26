import { defineConcept } from '@/shell/types'

export default defineConcept({
  id: 'composables',
  order: 5,
  title: 'Composables reutilizables',
  summary:
    'Lógica con estado extraída en funciones use*: argumentos reactivos con toValue, limpieza con onScopeDispose, cancelación de requests y persistencia.',
  level: 'intermedio',
  vueApis: [
    'MaybeRefOrGetter',
    'toValue',
    'onScopeDispose',
    'shallowRef',
    'watch',
    'AbortController',
  ],
  takeaways: [
    'Un composable es una función que encapsula estado + lógica reactiva y se limpia sola con el scope que lo creó.',
    'Aceptar MaybeRefOrGetter y leer con toValue() permite pasar un valor, un ref o un getter indistintamente.',
    'Devolver refs (no el valor) mantiene la reactividad al desestructurar el resultado.',
    'Son testeables sin UI: se ejecutan dentro de un componente mínimo con withSetup.',
  ],
  pitfalls: [
    'Llamarlos fuera de setup (por ejemplo en un callback async): pierden el scope y no se limpian.',
    'Leer el argumento una sola vez con .value en vez de dentro de un watch/getter: no reacciona a cambios.',
    'Ignorar respuestas fuera de orden: sin cancelar/descartar la anterior, "gana" la más lenta.',
  ],
  docs: 'https://vuejs.org/guide/reusability/composables.html',
})
