<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { ref } from 'vue'
import { useCartStore, useCatalogStore } from './stores'

const catalog = useCatalogStore()
const cart = useCartStore()

// state y getters se extraen con storeToRefs; las actions se usan desde el store.
const { products } = storeToRefs(catalog)
const { lines, total, count } = storeToRefs(cart)

const actionLog = ref<string[]>([])
const mutationLog = ref<string[]>([])

// Ambas suscripciones se cancelan solas cuando se desmonta el componente.
cart.$onAction(({ name, args, after, onError }) => {
  after(() => actionLog.value.unshift(`${name}(${args.join(', ')}) ✔`))
  onError((error) => actionLog.value.unshift(`${name} falló: ${String(error)}`))
})

cart.$subscribe((mutation) => {
  mutationLog.value.unshift(`mutación ${mutation.type} en «${mutation.storeId}»`)
})
</script>

<template>
  <div class="stack">
    <div class="grid-2">
      <section class="panel stack">
        <h2>Catálogo <span class="badge mono">options store</span></h2>
        <ul class="stack">
          <li v-for="product in products" :key="product.id" class="row">
            <span class="grow"
              >{{ product.name }} — <strong>${{ product.price }}</strong></span
            >
            <button type="button" class="btn" @click="cart.add(product.id)">Agregar</button>
          </li>
        </ul>
        <div class="row">
          <button type="button" class="btn" @click="catalog.applyDiscount(10)">
            −10 % precios
          </button>
          <button type="button" class="btn" @click="catalog.$reset()">$reset()</button>
        </div>
      </section>

      <section class="panel stack">
        <h2>Carrito <span class="badge mono">setup store</span></h2>
        <p v-if="lines.length === 0" class="muted">Vacío.</p>
        <ul v-else class="stack">
          <li v-for="line in lines" :key="line.product.id" class="row">
            <span class="grow">{{ line.quantity }} × {{ line.product.name }}</span>
            <strong>${{ line.subtotal }}</strong>
            <button
              type="button"
              class="btn btn-danger"
              :aria-label="`Quitar una unidad de ${line.product.name}`"
              @click="cart.remove(line.product.id)"
            >
              −
            </button>
          </li>
        </ul>
        <p>
          {{ count }} ítems · Total <strong>${{ total }}</strong>
        </p>
        <button type="button" class="btn" @click="cart.clear()">Vaciar</button>
      </section>
    </div>

    <div class="grid-2">
      <section class="panel">
        <h2>$onAction</h2>
        <pre class="log">{{ actionLog.join('\n') || 'Agregá o quitá productos…' }}</pre>
      </section>
      <section class="panel">
        <h2>$subscribe</h2>
        <pre class="log">{{ mutationLog.join('\n') || 'Sin mutaciones todavía.' }}</pre>
      </section>
    </div>

    <p class="muted">
      Aplicá el descuento al catálogo: el total del carrito cambia solo, porque su getter depende
      del otro store.
    </p>
  </div>
</template>

<style scoped>
.grow {
  flex: 1;
}
</style>
