/** Columna de `<DataTable>`: `key` es una propiedad real de la fila, así que un typo no compila. */
export interface DataTableColumn<T> {
  key: keyof T & string
  label: string
}
