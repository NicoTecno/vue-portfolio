import { defineConcept } from '@/shell/types'

export default defineConcept({
  id: 'forms-and-validation',
  order: 12,
  title: 'Formularios y validación',
  summary:
    'Un formulario de registro sin librerías: validadores puros, un composable useField/useForm, v-model con modificadores y componentes de campo accesibles.',
  level: 'intermedio',
  vueApis: ['v-model.trim', 'useId', 'defineExpose', 'useTemplateRef', 'reactive', 'computed'],
  takeaways: [
    'Los validadores son funciones puras (valor → mensaje | undefined): se componen y se testean sin Vue.',
    'El error se calcula (computed) y se muestra recién cuando el campo fue tocado: validación sin ruido.',
    'Un componente de campo accesible enlaza label, input y mensaje de error con useId y aria-describedby.',
    'defineExpose + template ref permite una API imperativa mínima (focus) sin romper el flujo declarativo.',
  ],
  pitfalls: [
    'Mostrar errores antes de que el usuario interactúe: abruma y genera rechazo.',
    'Desactivar el botón de enviar en silencio: al enviar con errores, marcá todo como tocado y enfocá el primero inválido.',
    'Validar solo en el cliente: toda regla de negocio crítica debe repetirse en el servidor.',
  ],
  docs: 'https://vuejs.org/guide/essentials/forms.html',
})
