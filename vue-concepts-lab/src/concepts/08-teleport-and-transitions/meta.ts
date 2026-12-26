import { defineConcept } from '@/shell/types'

export default defineConcept({
  id: 'teleport-and-transitions',
  order: 8,
  title: 'Teleport y transiciones',
  summary:
    'Un modal accesible que se renderiza en <body> con Teleport (foco, Escape, restauración) y listas animadas con Transition y TransitionGroup.',
  level: 'intermedio',
  vueApis: ['Teleport', 'Transition', 'TransitionGroup', 'defineModel', 'nextTick', 'v-if'],
  takeaways: [
    'Teleport mueve el DOM a otro lugar (por ejemplo <body>) sin perder el árbol lógico: props, provide y eventos siguen igual.',
    'Un modal correcto también administra el foco: enfocar al abrir, cerrar con Escape y devolver el foco al disparador.',
    'Transition anima la entrada/salida de un único elemento controlado por v-if/v-show, solo con clases CSS.',
    'TransitionGroup anima listas, incluido el movimiento de los elementos que se reordenan (clase *-move).',
  ],
  pitfalls: [
    'Animar elementos sin :key en TransitionGroup: Vue no puede seguirlos y no hay animación de movimiento.',
    'Olvidar position: absolute en .leave-active: el resto de la lista salta en vez de deslizarse.',
    'Ignorar prefers-reduced-motion: las animaciones deben poder desactivarse.',
  ],
  docs: 'https://vuejs.org/guide/built-ins/teleport.html',
})
