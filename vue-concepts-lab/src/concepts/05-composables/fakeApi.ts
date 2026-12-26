const COUNTRIES = [
  'Argentina',
  'Bolivia',
  'Brasil',
  'Chile',
  'Colombia',
  'Costa Rica',
  'Cuba',
  'Ecuador',
  'El Salvador',
  'España',
  'Guatemala',
  'Honduras',
  'México',
  'Nicaragua',
  'Panamá',
  'Paraguay',
  'Perú',
  'Uruguay',
  'Venezuela',
]

/** API simulada con latencia y soporte de cancelación vía AbortSignal. */
export function searchCountries(
  term: string,
  signal: AbortSignal,
  latencyMs = 600,
): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const needle = term.trim().toLowerCase()
      resolve(needle ? COUNTRIES.filter((name) => name.toLowerCase().includes(needle)) : [])
    }, latencyMs)

    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(new DOMException('Request cancelada', 'AbortError'))
      },
      { once: true },
    )
  })
}
