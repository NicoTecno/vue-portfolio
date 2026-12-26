export interface Movie {
  id: number
  title: string
  year: number
}

export type SortKey = 'title' | 'year'

export interface CatalogQuery {
  q: string
  sort: SortKey
  page: number
  pageSize: number
}

export interface CatalogPage {
  items: Movie[]
  total: number
  pages: number
  /** Página efectiva, ya acotada al rango válido. */
  page: number
}

export const movies: readonly Movie[] = [
  { id: 1, title: 'Metrópolis', year: 1927 },
  { id: 2, title: 'Ciudadano Kane', year: 1941 },
  { id: 3, title: 'Casablanca', year: 1942 },
  { id: 4, title: 'Psicosis', year: 1960 },
  { id: 5, title: '2001: Odisea del espacio', year: 1968 },
  { id: 6, title: 'El Padrino', year: 1972 },
  { id: 7, title: 'Taxi Driver', year: 1976 },
  { id: 8, title: 'Alien', year: 1979 },
  { id: 9, title: 'Blade Runner', year: 1982 },
  { id: 10, title: 'Volver al futuro', year: 1985 },
  { id: 11, title: 'Pulp Fiction', year: 1994 },
  { id: 12, title: 'Matrix', year: 1999 },
  { id: 13, title: 'Nueve reinas', year: 2000 },
  { id: 14, title: 'Ciudad de Dios', year: 2002 },
  { id: 15, title: 'El laberinto del fauno', year: 2006 },
  { id: 16, title: 'El secreto de sus ojos', year: 2009 },
  { id: 17, title: 'Relatos salvajes', year: 2014 },
  { id: 18, title: 'Interestelar', year: 2014 },
  { id: 19, title: 'Whiplash', year: 2014 },
  { id: 20, title: 'Parásitos', year: 2019 },
]

/** Filtrar → ordenar → paginar. Función pura: toda la lógica de la pantalla es testeable sin UI. */
export function queryCatalog(
  source: readonly Movie[],
  { q, sort, page, pageSize }: CatalogQuery,
): CatalogPage {
  const needle = q.trim().toLowerCase()
  const filtered = source.filter((movie) => movie.title.toLowerCase().includes(needle))

  const sorted = [...filtered].sort((a, b) =>
    sort === 'year' ? a.year - b.year : a.title.localeCompare(b.title, 'es'),
  )

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const safePage = Math.min(Math.max(1, Math.trunc(page)), pages)
  const start = (safePage - 1) * pageSize

  return {
    items: sorted.slice(start, start + pageSize),
    total: sorted.length,
    pages,
    page: safePage,
  }
}
