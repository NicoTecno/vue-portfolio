<script setup lang="ts">
import { computed, ref } from 'vue'
import DataList from './DataList.vue'

interface User {
  id: number
  name: string
  role: 'admin' | 'member'
}

interface Product {
  id: string
  title: string
  price: number
}

const users: User[] = [
  { id: 1, name: 'Ada Lovelace', role: 'admin' },
  { id: 2, name: 'Linus Torvalds', role: 'member' },
  { id: 3, name: 'Grace Hopper', role: 'admin' },
]

const products: Product[] = [
  { id: 'kb', title: 'Teclado mecánico', price: 120 },
  { id: 'ms', title: 'Mouse inalámbrico', price: 45 },
  { id: 'mn', title: 'Monitor 27"', price: 310 },
]

const selectedUser = ref<User | null>(null)
const search = ref('')
const visibleProducts = computed(() => {
  const needle = search.value.trim().toLowerCase()
  return products.filter((product) => product.title.toLowerCase().includes(needle))
})
</script>

<template>
  <div class="grid-2">
    <!-- T se infiere como User: `item.role` está tipado, sin casteos. -->
    <DataList :items="users" :selected-id="selectedUser?.id" @select="selectedUser = $event">
      <template #header="{ count }">
        <strong>Usuarios</strong> <span class="badge">{{ count }}</span>
      </template>
      <template #item="{ item, selected }">
        <span>{{ selected ? '✓' : '○' }}</span>
        <strong>{{ item.name }}</strong>
        <span class="badge" :class="{ 'badge--ok': item.role === 'admin' }">{{ item.role }}</span>
      </template>
    </DataList>

    <!-- El mismo componente, otro tipo (T = Product) y un slot #empty propio. -->
    <div class="stack">
      <input
        v-model="search"
        class="input"
        type="search"
        placeholder="Filtrar productos…"
        aria-label="Filtrar productos"
      />
      <DataList :items="visibleProducts">
        <template #item="{ item, index }">
          <span class="muted mono">{{ index + 1 }}.</span>
          {{ item.title }} — <strong>${{ item.price }}</strong>
        </template>
        <template #empty>
          <p class="muted" role="status">Ningún producto coincide con «{{ search }}».</p>
        </template>
      </DataList>
    </div>
  </div>

  <p class="muted">
    Seleccionado: <strong>{{ selectedUser?.name ?? 'nadie' }}</strong>
  </p>
</template>
