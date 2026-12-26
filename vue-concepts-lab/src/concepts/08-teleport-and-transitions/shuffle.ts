/** Fisher–Yates. Devuelve una copia; `random` es inyectable para poder testear. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index--) {
    const swapWith = Math.floor(random() * (index + 1))
    ;[result[index], result[swapWith]] = [result[swapWith]!, result[index]!]
  }
  return result
}
