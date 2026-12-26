<script setup lang="ts">
import { nextTick, ref, shallowRef, triggerRef } from 'vue'
import { useVirtualList } from './useVirtualList'

interface Row {
  id: number
  label: string
}

const buildRows = (count: number): Row[] =>
  Array.from({ length: count }, (_, index) => ({ id: index, label: `Fila #${index + 1}` }))

/* ───── 1. ref profundo vs shallowRef ───── */
const SIZE = 50_000
const benchmark = ref('Presioná el botón para medir.')

function measure(label: string, build: () => { value: Row[] }): string {
  const started = performance.now()
  const rows = build()
  let checksum = 0
  for (const row of rows.value) checksum += row.id // recorrer todo fuerza los Proxies del ref profundo
  return `${label}: ${(performance.now() - started).toFixed(1)} ms (checksum ${checksum})`
}

function runBenchmark() {
  const deep = measure('ref (profundo)', () => ref(buildRows(SIZE)) as { value: Row[] })
  const shallow = measure('shallowRef', () => shallowRef(buildRows(SIZE)))
  benchmark.value = `${deep}\n${shallow}\n(orden de magnitud: depende de tu equipo)`
}

// Con shallowRef solo cambia la referencia: mutar en profundidad exige triggerRef.
const bigList = shallowRef<Row[]>(buildRows(5))
function pushWithoutTrigger() {
  bigList.value.push({ id: bigList.value.length, label: 'sin trigger' })
}
function pushWithTrigger() {
  bigList.value.push({ id: bigList.value.length, label: 'con triggerRef' })
  triggerRef(bigList)
}

/* ───── 2. v-memo ───── */
const MEMO_ROWS = buildRows(2000)
const selectedId = ref(-1)
const useMemo = ref(true)
const memoReport = ref('Elegí una fila.')
let renderPasses = 0

// Solo para la demo: contar renders desde el template es un efecto secundario que NO se hace en producción.
function trace(): string {
  renderPasses++
  return ''
}

async function select(id: number) {
  const before = renderPasses
  selectedId.value = id
  await nextTick()
  memoReport.value = `${renderPasses - before} de ${MEMO_ROWS.length} filas se re-renderizaron`
}

/* ───── 3. Lista virtualizada ───── */
const hugeList = buildRows(10_000)
const ITEM_HEIGHT = 32
const { visible, range, onScroll } = useVirtualList(hugeList, {
  itemHeight: ITEM_HEIGHT,
  containerHeight: 256,
})
</script>

<template>
  <div class="stack">
    <section class="panel stack">
      <h2>1 · ref profundo vs shallowRef ({{ SIZE.toLocaleString('es-AR') }} filas)</h2>
      <button type="button" class="btn btn-primary" @click="runBenchmark">Medir</button>
      <pre class="log">{{ benchmark }}</pre>

      <div class="row">
        <button type="button" class="btn" @click="pushWithoutTrigger">push sin triggerRef</button>
        <button type="button" class="btn" @click="pushWithTrigger">push + triggerRef</button>
        <span class="muted">Filas en la lista chica: {{ bigList.length }}</span>
      </div>
      <p class="muted">
        «push sin triggerRef» no actualiza el contador (el shallowRef no ve la mutación interna). La
        próxima actualización lo pone al día.
      </p>
    </section>

    <section class="panel stack">
      <h2>2 · v-memo ({{ MEMO_ROWS.length.toLocaleString('es-AR') }} filas)</h2>
      <label class="row">
        <input v-model="useMemo" type="checkbox" /> Usar <code>v-memo</code>
      </label>
      <p class="muted" role="status">{{ memoReport }}</p>

      <ul v-if="useMemo" class="memo-list">
        <li
          v-for="row in MEMO_ROWS"
          :key="row.id"
          v-memo="[row.id === selectedId]"
          :class="{ 'is-selected': row.id === selectedId }"
          @click="select(row.id)"
        >
          {{ row.label }}{{ trace() }}
        </li>
      </ul>
      <ul v-else class="memo-list">
        <li
          v-for="row in MEMO_ROWS"
          :key="row.id"
          :class="{ 'is-selected': row.id === selectedId }"
          @click="select(row.id)"
        >
          {{ row.label }}{{ trace() }}
        </li>
      </ul>
    </section>

    <section class="panel stack">
      <h2>3 · Lista virtualizada ({{ hugeList.length.toLocaleString('es-AR') }} filas)</h2>
      <div class="viewport" tabindex="0" aria-label="Lista virtualizada" @scroll="onScroll">
        <div class="spacer" :style="{ height: `${range.totalHeight}px` }">
          <ul class="window" :style="{ transform: `translateY(${range.offsetTop}px)` }">
            <li
              v-for="{ item, index } in visible"
              :key="item.id"
              :style="{ height: `${ITEM_HEIGHT}px` }"
            >
              {{ item.label }} <span class="muted mono">(índice {{ index }})</span>
            </li>
          </ul>
        </div>
      </div>
      <p class="muted">
        Filas en el DOM ahora: <strong>{{ visible.length }}</strong> de
        {{ hugeList.length.toLocaleString('es-AR') }}.
      </p>
    </section>
  </div>
</template>

<style scoped>
.memo-list {
  max-height: 200px;
  margin: 0;
  padding: 0;
  overflow: auto;
  list-style: none;
  border: 1px solid var(--border);
  border-radius: 8px;
}

.memo-list li {
  padding: 0.25rem 0.75rem;
  cursor: pointer;
}

.memo-list li.is-selected {
  color: var(--primary-contrast);
  background: var(--primary);
}

.viewport {
  height: 256px;
  overflow: auto;
  border: 1px solid var(--border);
  border-radius: 8px;
}

.spacer {
  position: relative;
}

.window {
  margin: 0;
  padding: 0;
  list-style: none;
}

.window li {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0 0.75rem;
  border-bottom: 1px solid var(--border);
}
</style>
