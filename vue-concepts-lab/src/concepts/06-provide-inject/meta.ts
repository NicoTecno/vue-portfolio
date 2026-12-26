import { defineConcept } from '@/shell/types'

export default defineConcept({
  id: 'provide-inject',
  order: 6,
  title: 'Provide / inject y compound components',
  summary:
    'Compartir estado entre un componente raíz y sus descendientes sin prop drilling: contexto tipado con InjectionKey y un Tabs accesible armado con piezas.',
  level: 'intermedio',
  vueApis: ['provide', 'inject', 'InjectionKey', 'useId', 'defineModel', 'v-show'],
  takeaways: [
    'InjectionKey<T> tipa el contrato: provide e inject quedan verificados por el compilador.',
    'Un compound component (AppTabs + AppTab + AppTabPanel) expone una API declarativa y esconde el estado compartido.',
    'El provide más cercano gana: se puede sobrescribir un contexto en un subárbol.',
    'Un helper use*Context que lanza un error claro evita fallos silenciosos por usar una pieza fuera de su raíz.',
  ],
  pitfalls: [
    'Proveer un valor primitivo (no un ref/computed): los descendientes no ven los cambios posteriores.',
    'Usar strings como clave: colisionan y no tipan; usá Symbol dentro de un InjectionKey.',
    'Abusar de provide/inject para todo: para estado global de la app corresponde un store (concepto 10).',
  ],
  docs: 'https://vuejs.org/guide/components/provide-inject.html',
})
