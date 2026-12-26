import { h, type FunctionalComponent } from 'vue'

/** Íconos de trazo en una grilla de 24×24. Un solo path por ícono: fáciles de auditar y de extender. */
const ICONS = {
  plus: 'M12 5v14M5 12h14',
  x: 'M6 6l12 12M18 6L6 18',
  'arrow-left': 'M19 12H5M11 6l-6 6 6 6',
  'arrow-right': 'M5 12h14M13 6l6 6-6 6',
  'arrow-up': 'M12 19V5M6 11l6-6 6 6',
  'arrow-down': 'M12 5v14M6 13l6 6 6-6',
  'chevron-down': 'M6 9l6 6 6-6',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  search: 'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM20 20l-4.2-4.2',
  check: 'M5 12l5 5 9-10',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  users:
    'M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM20 20v-1.5a3.5 3.5 0 0 0-2.5-3.35M15.5 4.2a3.5 3.5 0 0 1 0 6.6',
  sliders: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6',
  logout: 'M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9',
  board: 'M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v6h-4z',
  calendar: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4',
  alert: 'M12 4l9 16H3zM12 10v4M12 17v.5',
} as const

export type IconName = keyof typeof ICONS

export interface BaseIconProps {
  name: IconName
  size?: number | string
  /** Con `title` el ícono pasa a ser una imagen con nombre accesible; sin él es decorativo. */
  title?: string
}

/**
 * Componente funcional con render function: sin estado ni ciclo de vida, solo props → vnodes.
 * Es la herramienta justa cuando un componente es "una función de sus props" (ver docs/concept-map.md).
 * Como no declara `props`, Vue le pasa todos los atributos; `class`, `style` y listeners
 * igualmente se heredan al `<svg>` raíz.
 */
export const BaseIcon: FunctionalComponent<BaseIconProps> = ({ name, size = 18, title }) =>
  h(
    'svg',
    {
      class: 'base-icon',
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      role: title ? 'img' : undefined,
      'aria-hidden': title ? undefined : 'true',
      'aria-label': title,
      focusable: 'false',
    },
    [h('path', { d: ICONS[name] })],
  )

export default BaseIcon
