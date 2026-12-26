/** Parsea `YYYY-MM-DD` como fecha LOCAL (no UTC) para evitar corrimientos de un día. */
function parseIsoDate(isoDate: string): Date | null {
  const [year, month, day] = isoDate.split('-').map(Number)
  if (!year || !month || !day) return null
  return new Date(year, month - 1, day)
}

/** `2026-11-20` → «20 nov» */
export function formatShortDate(isoDate: string, locale = 'es-AR'): string {
  const date = parseIsoDate(isoDate)
  if (!date) return isoDate
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(date)
}

/** Vence al terminar el día indicado. `now` es inyectable para testear sin depender del reloj. */
export function isOverdue(isoDate: string, now: Date = new Date()): boolean {
  const date = parseIsoDate(isoDate)
  if (!date) return false
  const endOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999)
  return endOfDay.getTime() < now.getTime()
}

/** Fecha local → `YYYY-MM-DD`. */
export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}
