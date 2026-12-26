import { h, type FunctionalComponent, type PropType } from 'vue'

interface Props {
  level: 1 | 2 | 3 | 4 | 5 | 6
}

/**
 * Componente funcional: una función pura (props, ctx) → VNode.
 * Con un template habría que repetir seis `v-if`; con h() el tag es una expresión.
 */
export const DynamicHeading: FunctionalComponent<Props> = (props, { slots }) =>
  h(`h${props.level}`, slots.default?.())

// Los funcionales declaran sus props explícitamente; sin esto todo llegaría como attrs.
DynamicHeading.props = {
  level: { type: Number as PropType<Props['level']>, required: true },
}
