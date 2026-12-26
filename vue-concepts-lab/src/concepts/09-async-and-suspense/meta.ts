import { defineConcept } from '@/shell/types'

export default defineConcept({
  id: 'async-and-suspense',
  order: 9,
  title: 'Componentes asíncronos, Suspense y error boundaries',
  summary:
    'Carga diferida con defineAsyncComponent (loading, error, timeout), dependencias asíncronas con await en <script setup> + Suspense, y contención de fallos con onErrorCaptured.',
  level: 'avanzado',
  vueApis: [
    'defineAsyncComponent',
    'Suspense',
    'top-level await',
    'onErrorCaptured',
    'defineSlots',
    'shallowRef',
  ],
  takeaways: [
    'defineAsyncComponent parte el bundle: el código del componente se descarga recién cuando se necesita.',
    'Un componente con await en <script setup> declara una dependencia asíncrona; <Suspense> muestra un fallback hasta que todas resuelven.',
    'onErrorCaptured + return false convierte un componente en error boundary: el fallo queda contenido y el resto de la app sigue viva.',
    'Los estados loading/error/timeout se modelan como parte de la UI, no como casos excepcionales.',
  ],
  pitfalls: [
    'Guardar un componente en un ref profundo: usá shallowRef o markRaw para no volverlo reactivo.',
    'Olvidar el <Suspense> ancestro: un componente con await en setup no renderiza sin él.',
    'No ofrecer "Reintentar": un error de red transitorio no debería dejar la pantalla rota.',
  ],
  docs: 'https://vuejs.org/guide/built-ins/suspense.html',
})
