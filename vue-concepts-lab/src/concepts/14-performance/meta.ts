import { defineConcept } from '@/shell/types'

export default defineConcept({
  id: 'performance',
  order: 14,
  title: 'Performance: shallowRef, v-memo y virtualización',
  summary:
    'Medí antes de optimizar: reactividad superficial para datasets grandes, v-memo para saltear re-renders y una lista virtualizada de 10.000 filas.',
  level: 'avanzado',
  vueApis: ['shallowRef', 'triggerRef', 'markRaw', 'v-memo', 'v-once', 'computed'],
  takeaways: [
    'La reactividad profunda tiene un costo por cada objeto anidado: con miles de filas inmutables, shallowRef lo evita.',
    'v-memo salta el re-render de un subárbol mientras sus dependencias no cambien (útil en listas largas).',
    'Virtualizar (renderizar solo lo visible) escala mejor que cualquier micro-optimización: el DOM es lo caro.',
    'La lógica de ventana es una función pura: se testea sin DOM y se reutiliza en cualquier componente.',
  ],
  pitfalls: [
    'Optimizar sin medir: la mayoría de las pantallas no lo necesitan y el código queda más difícil de leer.',
    'Mutar un shallowRef en profundidad (arr.value.push): no dispara nada; reemplazá el valor o usá triggerRef.',
    'Usar v-memo con dependencias incompletas: la UI queda desactualizada de forma silenciosa.',
  ],
  docs: 'https://vuejs.org/guide/best-practices/performance.html',
})
