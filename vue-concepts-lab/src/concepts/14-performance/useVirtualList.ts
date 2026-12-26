import { computed, ref, toValue, type MaybeRefOrGetter } from 'vue'
import { computeWindow } from './virtualWindow'

export interface UseVirtualListOptions {
  itemHeight: number
  containerHeight: number
  overscan?: number
}

/**
 * Lista virtualizada: solo expone el tramo visible de `items`.
 * Se usa con un contenedor de alto fijo y `@scroll="onScroll"`.
 */
export function useVirtualList<T>(
  items: MaybeRefOrGetter<readonly T[]>,
  { itemHeight, containerHeight, overscan }: UseVirtualListOptions,
) {
  const scrollTop = ref(0)

  const range = computed(() =>
    computeWindow({
      total: toValue(items).length,
      itemHeight,
      containerHeight,
      scrollTop: scrollTop.value,
      overscan,
    }),
  )

  const visible = computed(() =>
    toValue(items)
      .slice(range.value.start, range.value.end)
      .map((item, offset) => ({ item, index: range.value.start + offset })),
  )

  function onScroll(event: Event) {
    scrollTop.value = (event.target as HTMLElement).scrollTop
  }

  return { visible, range, scrollTop, onScroll }
}
