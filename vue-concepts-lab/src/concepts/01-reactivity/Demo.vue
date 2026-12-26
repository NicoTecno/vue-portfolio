<script setup lang="ts">
import { nextTick, onWatcherCleanup, reactive, ref, toRef, useTemplateRef, watch } from 'vue'
import { useCart } from './cart'

/* ───── 1. computed: cacheo ───── */
const cart = useCart([
  { id: 1, name: 'Teclado', price: 120, qty: 1 },
  { id: 2, name: 'Mouse', price: 45, qty: 2 },
])
const { items, discount } = cart // desestructurar es seguro: son refs gracias a toRefs
const cacheReport = ref('Todavía no leíste el computed.')

function readSubtotalThreeTimes() {
  const before = cart.getSubtotalRuns()
  void cart.subtotal.value
  void cart.subtotal.value
  void cart.subtotal.value
  cacheReport.value = `3 lecturas → el getter corrió ${cart.getSubtotalRuns() - before} vez/veces`
}

/* ───── 2. watch + onWatcherCleanup: debounce sin flags ───── */
const query = ref('')
const searches = ref<string[]>([])

watch(query, (value) => {
  if (value.trim() === '') return
  const timer = setTimeout(() => searches.value.unshift(`buscar("${value}")`), 400)
  // Corre antes de la próxima ejecución del callback y al desmontar el componente.
  onWatcherCleanup(() => clearTimeout(timer))
})

/* ───── 3. batching + nextTick ───── */
const clicks = ref(0)
const watcherRuns = ref(0)
const domReport = ref('')
const counterEl = useTemplateRef<HTMLElement>('counter')

watch(clicks, () => {
  watcherRuns.value++
})

async function bumpThreeTimes() {
  clicks.value++
  clicks.value++
  clicks.value++
  const before = counterEl.value?.textContent
  await nextTick()
  domReport.value = `DOM antes de nextTick: ${before} · después: ${counterEl.value?.textContent}`
}

/* ───── 4. desestructuración: copia vs ref conectado ───── */
const profile = reactive({ name: 'Ada' })
const { name: copiedName } = profile // copia de un string: queda congelada
const connectedName = toRef(profile, 'name') // ref enlazado a la propiedad
</script>

<template>
  <div class="stack">
    <section class="panel stack">
      <h2>1 · computed cachea</h2>
      <ul class="stack">
        <li v-for="item in items" :key="item.id" class="row">
          {{ item.name }} (${{ item.price }}) ×
          <input
            v-model.number="item.qty"
            class="input qty"
            type="number"
            min="0"
            :aria-label="`Cantidad de ${item.name}`"
          />
        </li>
      </ul>
      <label class="row">
        Descuento
        <select v-model.number="discount" class="input">
          <option :value="0">0%</option>
          <option :value="0.1">10%</option>
          <option :value="0.25">25%</option>
        </select>
      </label>
      <p>
        Subtotal <strong>${{ cart.subtotal }}</strong> · Total <strong>${{ cart.total }}</strong>
      </p>
      <div class="row">
        <button type="button" class="btn btn-primary" @click="readSubtotalThreeTimes">
          Leer subtotal 3 veces
        </button>
        <span class="muted">{{ cacheReport }}</span>
      </div>
      <p class="muted">
        Probá: clic sin cambiar nada → 0 ejecuciones. Cambiá una cantidad y clic → 1 ejecución.
      </p>
    </section>

    <section class="panel stack">
      <h2>2 · watch + onWatcherCleanup (debounce)</h2>
      <input
        v-model="query"
        class="input"
        placeholder="Escribí rápido…"
        aria-label="Término de búsqueda"
      />
      <pre class="log">{{ searches.join('\n') || 'Solo se dispara la última pulsación.' }}</pre>
    </section>

    <section class="panel stack">
      <h2>3 · batching + nextTick</h2>
      <div class="row">
        <button type="button" class="btn btn-primary" @click="bumpThreeTimes">
          Incrementar 3 veces seguidas
        </button>
        <span>
          clicks = <strong ref="counter">{{ clicks }}</strong> · ejecuciones del watcher:
          <strong>{{ watcherRuns }}</strong>
        </span>
      </div>
      <p class="muted">
        {{ domReport || 'Cada clic suma 3 al contador pero el watcher corre 1 vez.' }}
      </p>
    </section>

    <section class="panel stack">
      <h2>4 · desestructurar reactive</h2>
      <input v-model="profile.name" class="input" aria-label="Nombre" />
      <p>
        Copia desestructurada: <code>{{ copiedName }}</code> (congelada) · toRef:
        <code>{{ connectedName }}</code> (conectado)
      </p>
    </section>
  </div>
</template>

<style scoped>
.qty {
  width: 5rem;
}
</style>
