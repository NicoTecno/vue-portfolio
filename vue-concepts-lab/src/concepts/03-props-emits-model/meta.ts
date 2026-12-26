import { defineConcept } from '@/shell/types'

export default defineConcept({
  id: 'props-emits-model',
  order: 3,
  title: 'Props, eventos y v-model',
  summary:
    'Contrato de un componente: props tipadas con defaults, eventos tipados y v-model (incluido uno con modificador propio) con defineModel.',
  level: 'basico',
  vueApis: ['defineProps', 'defineEmits', 'defineModel', 'v-model modifiers', 'props destructure'],
  takeaways: [
    'Los datos bajan por props y los cambios suben por eventos: el hijo nunca muta una prop.',
    'defineModel encapsula el par prop + evento update:*; con "set" podés transformar o validar lo que se emite.',
    'La desestructuración de props (3.5) conserva reactividad y permite defaults nativos de JavaScript.',
    'Los modificadores de v-model (.trim, .number y los propios) llegan al hijo como un objeto en defineModel.',
  ],
  pitfalls: [
    'Mutar una prop dentro del hijo: Vue avisa en desarrollo y rompe el flujo de datos de un solo sentido.',
    'Pasar objetos nuevos en cada render como prop: el hijo se re-renderiza aunque el contenido sea igual.',
    'Olvidar que los booleanos en el template sin valor (<Comp open />) se interpretan como true.',
  ],
  docs: 'https://vuejs.org/guide/components/v-model.html',
})
