import { defineConcept } from '@/shell/types'

export default defineConcept({
  id: 'slots-and-generics',
  order: 4,
  title: 'Slots con scope y componentes genéricos',
  summary:
    'Un único componente de lista reutilizable para cualquier tipo de dato: slots con scope tipados con defineSlots y genéricos con <script generic>.',
  level: 'intermedio',
  vueApis: ['<slot>', 'scoped slots', 'defineSlots', 'generic', '$slots', 'v-slot'],
  takeaways: [
    'El componente decide la estructura y el comportamiento; el padre decide cómo se ve cada pieza (inversión de control).',
    'Con generic="T" el tipo de los items fluye hasta los props del slot: item queda tipado en el padre sin casteos.',
    'defineSlots documenta y verifica el contrato de cada slot; los slots opcionales se marcan con "?".',
    'El contenido por defecto de un slot (fallback) mantiene usable al componente sin configuración.',
  ],
  pitfalls: [
    'Pasar todo por props (renderItem, formatters…) cuando un slot expresa mejor la intención.',
    'Preguntar por $slots.x sin necesidad: renderizar un wrapper vacío deja huecos y márgenes fantasma.',
    'Perder el tipo genérico al envolver el componente en otro sin repetir generic="T".',
  ],
  docs: 'https://vuejs.org/guide/components/slots.html',
})
