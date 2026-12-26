import { defineComponent, h } from 'vue'
import { flattenSlot } from './flattenSlot'

/**
 * Intercala un separador entre los hijos del slot por defecto, sin importar cuántos haya
 * ni cómo se generaron (v-for, v-if…). Un template no puede iterar sobre los hijos de un slot.
 */
export const SeparatedList = defineComponent({
  name: 'SeparatedList',
  props: {
    separator: { type: String, default: '·' },
  },
  setup(props, { slots }) {
    return () => {
      const children = flattenSlot(slots.default?.() ?? [])

      return h(
        'div',
        { class: 'row' },
        children.flatMap((child, index) =>
          index === 0
            ? [child]
            : [h('span', { class: 'muted', 'aria-hidden': 'true' }, props.separator), child],
        ),
      )
    }
  },
})
