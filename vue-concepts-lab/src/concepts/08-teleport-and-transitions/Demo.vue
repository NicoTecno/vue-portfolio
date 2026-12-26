<script setup lang="ts">
import { ref } from 'vue'
import ModalDialog from './ModalDialog.vue'
import { shuffle } from './shuffle'

/* ───── Modal con Teleport ───── */
const modalOpen = ref(false)
const confirmed = ref(false)

function confirm(close: () => void) {
  confirmed.value = true
  close()
}

/* ───── Lista con TransitionGroup ───── */
interface Task {
  id: number
  label: string
}

let nextId = 4
const tasks = ref<Task[]>([
  { id: 1, label: 'Leer la guía de reactividad' },
  { id: 2, label: 'Escribir un composable' },
  { id: 3, label: 'Testear con Vitest' },
])

function addTask() {
  tasks.value.push({ id: nextId, label: `Tarea nueva #${nextId}` })
  nextId++
}

function removeTask(id: number) {
  tasks.value = tasks.value.filter((task) => task.id !== id)
}

function shuffleTasks() {
  tasks.value = shuffle(tasks.value)
}
</script>

<template>
  <div class="stack">
    <section class="panel stack">
      <h2>Modal con Teleport + Transition</h2>
      <div class="row">
        <button type="button" class="btn btn-primary" @click="modalOpen = true">Abrir modal</button>
        <span class="muted" role="status">
          {{ confirmed ? 'Confirmado ✔' : 'Sin confirmar todavía' }}
        </span>
      </div>
      <p class="muted">
        Inspeccioná el DOM: el diálogo vive en <code>&lt;body&gt;</code>. Probá Escape, clic en el
        fondo y fijate adónde vuelve el foco.
      </p>

      <ModalDialog v-model="modalOpen" title="¿Confirmás la acción?">
        <p>Este contenido pertenece al componente padre, aunque el DOM esté en otro lugar.</p>
        <template #footer="{ close }">
          <button type="button" class="btn btn-primary" @click="confirm(close)">Confirmar</button>
          <button type="button" class="btn" @click="close">Cancelar</button>
        </template>
      </ModalDialog>
    </section>

    <section class="panel stack">
      <h2>Lista con TransitionGroup</h2>
      <div class="row">
        <button type="button" class="btn" @click="addTask">Agregar</button>
        <button type="button" class="btn" @click="shuffleTasks">Mezclar</button>
      </div>
      <TransitionGroup name="list" tag="ul" class="tasks">
        <li v-for="task in tasks" :key="task.id" class="task">
          <span>{{ task.label }}</span>
          <button
            type="button"
            class="btn btn-danger"
            :aria-label="`Quitar ${task.label}`"
            @click="removeTask(task.id)"
          >
            Quitar
          </button>
        </li>
      </TransitionGroup>
    </section>
  </div>
</template>

<style scoped>
.tasks {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.task {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.5rem 0.75rem;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 8px;
}

.list-move,
.list-enter-active,
.list-leave-active {
  transition: all 0.3s ease;
}

.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: translateX(24px);
}

/* Saca al elemento que se va del flujo para que los demás se deslicen suavemente. */
.list-leave-active {
  position: absolute;
  width: 100%;
}
</style>
