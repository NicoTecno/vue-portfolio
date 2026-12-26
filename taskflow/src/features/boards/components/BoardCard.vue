<script setup lang="ts">
import { RouterLink } from 'vue-router'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseIcon from '@/shared/ui/BaseIcon'
import { formatShortDate } from '@/shared/utils/date'
import type { BoardSummary } from '../domain/types'

const { board, canDelete = false } = defineProps<{
  board: BoardSummary
  canDelete?: boolean
}>()

const emit = defineEmits<{
  remove: [board: BoardSummary]
}>()
</script>

<template>
  <article class="board-card">
    <h2 class="board-card__title">
      <!-- El enlace cubre toda la tarjeta (::after); el botón de eliminar queda por encima. -->
      <RouterLink :to="{ name: 'board', params: { boardId: board.id } }" class="board-card__link">
        {{ board.name }}
      </RouterLink>
    </h2>

    <p class="board-card__description">{{ board.description || 'Sin descripción.' }}</p>

    <footer class="board-card__footer">
      <span>{{ board.taskCount }} {{ board.taskCount === 1 ? 'tarjeta' : 'tarjetas' }}</span>
      <span class="board-card__date">
        <BaseIcon name="calendar" :size="14" />
        {{ formatShortDate(board.createdAt.slice(0, 10)) }}
      </span>
      <BaseButton
        v-if="canDelete"
        class="board-card__delete"
        variant="ghost"
        size="sm"
        :aria-label="`Eliminar el tablero ${board.name}`"
        @click="emit('remove', board)"
      >
        <BaseIcon name="trash" :size="16" />
      </BaseButton>
    </footer>
  </article>
</template>

<style scoped>
.board-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  height: 100%;
  padding: var(--space-5);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  transition:
    box-shadow 0.15s ease,
    border-color 0.15s ease;
}

.board-card:hover,
.board-card:focus-within {
  border-color: var(--color-primary);
  box-shadow: var(--shadow-md);
}

.board-card__title {
  margin: 0;
  font-size: 1.1rem;
}

.board-card__link {
  color: inherit;
  text-decoration: none;
}

.board-card__link::after {
  position: absolute;
  inset: 0;
  content: '';
}

.board-card__link:focus-visible {
  outline: none;
}

.board-card:has(.board-card__link:focus-visible) {
  box-shadow: var(--focus-ring);
}

.board-card__description {
  flex: 1;
  margin: 0;
  color: var(--color-text-muted);
}

.board-card__footer {
  display: flex;
  gap: var(--space-4);
  align-items: center;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.board-card__date {
  display: inline-flex;
  gap: var(--space-1);
  align-items: center;
}

.board-card__delete {
  position: relative;
  z-index: 1;
  margin-left: auto;
}
</style>
