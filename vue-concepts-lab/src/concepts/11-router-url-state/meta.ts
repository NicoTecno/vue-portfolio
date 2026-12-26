import { defineConcept } from '@/shell/types'

export default defineConcept({
  id: 'router-url-state',
  order: 11,
  title: 'Vue Router: la URL como estado',
  summary:
    'Filtros, orden y paginación sincronizados con la query string mediante un composable, y un guard de salida que protege cambios sin guardar.',
  level: 'intermedio',
  vueApis: [
    'useRoute',
    'useRouter',
    'router.replace',
    'onBeforeRouteLeave',
    'RouterLink',
    'scrollBehavior',
  ],
  takeaways: [
    'Si el estado de una pantalla debe poder compartirse o recargarse, su fuente de verdad es la URL.',
    'Un computed con get/set sobre route.query se usa como un ref más y mantiene la URL sincronizada.',
    'replace evita llenar el historial con cada tecla; push se reserva para navegaciones "reales".',
    'onBeforeRouteLeave permite cancelar la navegación (return false) mientras haya cambios sin guardar.',
  ],
  pitfalls: [
    'Escribir varios query params en el mismo tick con dos replace: el segundo pisa al primero (lee la query vieja).',
    'Confiar en que un parámetro es un número válido: la URL es entrada del usuario; validá y usá un default.',
    'Usar window.location en lugar del router: se rompe el SPA y se recarga la página.',
  ],
  docs: 'https://router.vuejs.org/guide/essentials/navigation.html',
})
