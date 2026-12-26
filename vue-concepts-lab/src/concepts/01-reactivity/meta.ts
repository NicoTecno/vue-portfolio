import { defineConcept } from '@/shell/types'

export default defineConcept({
  id: 'reactivity',
  order: 1,
  title: 'Sistema de reactividad',
  summary:
    'ref, reactive, computed y watch: cómo Vue rastrea dependencias, cachea valores derivados y agrupa las actualizaciones del DOM.',
  level: 'basico',
  vueApis: [
    'ref',
    'reactive',
    'computed',
    'watch',
    'watchEffect',
    'onWatcherCleanup',
    'toRefs',
    'nextTick',
    'useTemplateRef',
  ],
  takeaways: [
    'computed cachea: el getter solo se re-ejecuta cuando cambia una dependencia que realmente leyó.',
    'Los cambios síncronos se agrupan: tres incrementos seguidos disparan un único watcher y un único render.',
    'El DOM se actualiza en el siguiente tick: si necesitás leerlo ya actualizado, esperá nextTick().',
    'onWatcherCleanup (Vue 3.5) cancela el efecto anterior sin armar flags manuales: ideal para debounce y requests.',
  ],
  pitfalls: [
    'Desestructurar un reactive copia los valores y rompe la reactividad: usá toRefs / toRef.',
    'Poner efectos secundarios dentro de un computed: debe ser una función pura de sus dependencias.',
    'Esperar que el DOM ya esté actualizado justo después de mutar el estado, sin await nextTick().',
  ],
  docs: 'https://vuejs.org/guide/essentials/reactivity-fundamentals.html',
})
