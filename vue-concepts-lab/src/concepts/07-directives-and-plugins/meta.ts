import { defineConcept } from '@/shell/types'

export default defineConcept({
  id: 'directives-and-plugins',
  order: 7,
  title: 'Directivas personalizadas y plugins',
  summary:
    'Extender Vue: directivas con ciclo de vida propio para tocar el DOM (v-focus, v-click-outside, v-long-press) y un plugin de i18n con provide, propiedad global y tipos.',
  level: 'intermedio',
  vueApis: [
    'Directive',
    'withDirectives',
    'app.use',
    'app.provide',
    'globalProperties',
    'ComponentCustomProperties',
  ],
  takeaways: [
    'Las directivas son para acceso directo al DOM reutilizable; la lógica de estado va en componentes o composables.',
    'Cada directiva puede usar mounted / updated / unmounted: lo que se registra al montar se limpia al desmontar.',
    'Un plugin es un objeto con install(app): registra componentes, directivas, provide y propiedades globales.',
    'Con module augmentation de ComponentCustomProperties, $t queda tipado en todos los templates.',
  ],
  pitfalls: [
    'Guardar estado por elemento en variables de módulo: usá un WeakMap para no filtrar memoria.',
    'Capturar binding.value solo en mounted: si el handler cambia, la directiva usa uno viejo; actualizalo en updated.',
    'Preferir globalProperties sobre provide/inject: es más difícil de tipar y de testear.',
  ],
  docs: 'https://vuejs.org/guide/reusability/custom-directives.html',
})
