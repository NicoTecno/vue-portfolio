import type { Pinia } from 'pinia'
import { useBoardsStore, useBoardStore } from '@/features/boards'
import { useTeamStore } from '@/features/team'

/**
 * Olvida los datos de la persona que tenía la sesión: así quien inicie sesión después en el mismo
 * navegador no ve ni un instante los tableros de la anterior.
 *
 * Vive en la capa `app` porque es la única que conoce a todas las features (ninguna feature debe
 * importar a otra solo para limpiarla). Se dispara desde `createApp` cuando la sesión termina.
 */
export function clearUserData(pinia: Pinia): void {
  useBoardsStore(pinia).clear()
  useBoardStore(pinia).clear()
  useTeamStore(pinia).clear()
}
