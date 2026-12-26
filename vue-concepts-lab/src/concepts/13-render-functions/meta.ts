import { defineConcept } from '@/shell/types'

export default defineConcept({
  id: 'render-functions',
  order: 13,
  title: 'Render functions y componentes dinámicos',
  summary:
    'Cuándo los templates no alcanzan: h(), componentes funcionales, manipulación de los hijos de un slot y <component :is> con registro de vistas.',
  level: 'avanzado',
  vueApis: [
    'h',
    'FunctionalComponent',
    'Fragment',
    'Comment',
    'component :is',
    'markRaw',
    'shallowRef',
  ],
  takeaways: [
    'Un template es azúcar para render functions: h(tag, props, children) construye el mismo VNode.',
    'Recorrer y transformar los hijos de un slot (separadores, wrappers) es el caso típico donde h() gana.',
    'Los componentes funcionales son funciones puras (props, ctx) → VNode, sin estado ni ciclo de vida.',
    '<component :is> elige el componente en runtime; guardalos con markRaw / shallowRef para que no sean reactivos.',
  ],
  pitfalls: [
    'Un v-for dentro de un slot llega como un Fragment: aplanalo antes de iterar los hijos.',
    'Declarar un componente en un ref/reactive profundo: Vue lo envuelve en Proxy y avisa en consola.',
    'Usar render functions por costumbre: si un template lo resuelve, el template es más legible y optimizable.',
  ],
  docs: 'https://vuejs.org/guide/extras/render-function.html',
})
