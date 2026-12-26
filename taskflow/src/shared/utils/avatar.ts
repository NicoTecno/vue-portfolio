/** «Ada Lovelace» → «AL»; «Ada» → «AD»; vacío → «?» */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]
  if (!first) return '?'

  const last = parts.length > 1 ? parts[parts.length - 1] : undefined
  const second = last ? last.charAt(0) : first.charAt(1)
  return (first.charAt(0) + second).toUpperCase()
}

/** Matiz (0–359) estable para un texto: el mismo nombre siempre tiene el mismo color. */
export function hueFromString(value: string): number {
  let hash = 0
  for (const char of value) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 360
  return hash
}
