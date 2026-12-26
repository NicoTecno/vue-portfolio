import { vi } from 'vitest'

/** Espera (reintentando) a que se cumpla una condición asíncrona de la UI. */
export function eventually<T>(assertion: () => T | Promise<T>, timeout = 8000): Promise<T> {
  return vi.waitFor(assertion, { timeout, interval: 10 })
}

/** Escribe en un campo como lo haría una persona: cambia el valor y dispara `input`. */
export function typeInto(field: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  field.value = value
  field.dispatchEvent(new Event('input', { bubbles: true }))
}

/** Elige una opción de un `<select>` y dispara `change`. */
export function choose(select: HTMLSelectElement, value: string): void {
  select.value = value
  select.dispatchEvent(new Event('change', { bubbles: true }))
}

/** Envía un formulario sin depender de `requestSubmit` (jsdom lo soporta, pero esto es más explícito). */
export function submit(form: HTMLFormElement): void {
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
}

/** Como `querySelector`, pero falla con un mensaje claro si no encuentra nada (evita los `!`). */
export function requireElement<T extends Element = HTMLElement>(
  root: ParentNode,
  selector: string,
): T {
  const element = root.querySelector<T>(selector)
  if (!element) throw new Error(`No se encontró «${selector}»`)
  return element
}

/** Primer elemento que coincide con el selector y cuyo texto contiene `text`. */
export function findByText<T extends HTMLElement = HTMLElement>(
  root: ParentNode,
  selector: string,
  text: string,
): T | undefined {
  return Array.from(root.querySelectorAll<T>(selector)).find((element) =>
    element.textContent?.includes(text),
  )
}
