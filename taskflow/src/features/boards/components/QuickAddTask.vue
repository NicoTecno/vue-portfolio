<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import { vClickOutside } from '@/shared/directives'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseIcon from '@/shared/ui/BaseIcon'
import BaseInput from '@/shared/ui/BaseInput.vue'
import { useBoardActions } from '../composables/useBoardActions'

const { columnId } = defineProps<{
  columnId: string
}>()

// Componente «contenedor»: habla con las acciones del tablero directamente (en vez de subir un evento
// por cada nivel) porque crear una tarjeta es lo único que hace.
const actions = useBoardActions()

const isOpen = ref(false)
const title = ref('')
const saving = ref(false)

const titleInput = useTemplateRef<InstanceType<typeof BaseInput>>('title-input')
const openButton = useTemplateRef<HTMLButtonElement>('open-button')

async function openForm() {
  isOpen.value = true
  await nextTick()
  titleInput.value?.focus()
}

async function closeForm(restoreFocus = true) {
  isOpen.value = false
  title.value = ''
  if (!restoreFocus) return

  await nextTick()
  openButton.value?.focus() // el foco vuelve al botón que abrió el formulario
}

/**
 * `v-click-outside`: tocar cualquier otra cosa con el campo vacío cierra el formulario (así se
 * comporta un tablero Kanban). Con texto escrito NO se cierra: perder lo tipeado por un clic
 * sin querer sería peor que dejar el formulario abierto. El foco se queda donde la persona tocó.
 */
function onClickOutside() {
  if (isOpen.value && title.value.trim() === '') void closeForm(false)
}

async function submit() {
  const text = title.value.trim()
  if (saving.value) return
  if (text === '') {
    titleInput.value?.focus()
    return
  }

  saving.value = true
  const ok = await actions.createTask(columnId, text)
  saving.value = false

  // Si salió bien, el formulario sigue abierto y vacío para cargar varias tarjetas seguidas.
  // Si falló, el texto se conserva para reintentar.
  if (ok) title.value = ''
  titleInput.value?.focus()
}
</script>

<template>
  <div class="quick-add">
    <form
      v-if="isOpen"
      v-click-outside="onClickOutside"
      class="quick-add__form"
      novalidate
      @submit.prevent="submit"
      @keydown.esc="closeForm()"
    >
      <BaseInput
        ref="title-input"
        v-model="title"
        label="Título de la nueva tarjeta"
        hide-label
        placeholder="Título de la tarjeta"
        maxlength="120"
        autocomplete="off"
      />
      <div class="quick-add__actions">
        <BaseButton type="submit" variant="primary" size="sm" :loading="saving">Agregar</BaseButton>
        <BaseButton variant="ghost" size="sm" @click="closeForm()">Cancelar</BaseButton>
      </div>
    </form>

    <button v-else ref="open-button" type="button" class="quick-add__open" @click="openForm">
      <BaseIcon name="plus" :size="16" />
      Agregar tarjeta
    </button>
  </div>
</template>

<style scoped>
.quick-add__open {
  display: flex;
  gap: var(--space-2);
  align-items: center;
  width: 100%;
  padding: var(--space-2) var(--space-3);
  font: inherit;
  color: var(--color-text-muted);
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-md);
}

.quick-add__open:hover {
  color: var(--color-text);
  background: var(--color-surface);
}

.quick-add__open:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.quick-add__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.quick-add__actions {
  display: flex;
  gap: var(--space-2);
}
</style>
