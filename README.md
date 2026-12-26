# Portfolio de Vue.js

Dos proyectos para **aprender Vue 3 a fondo y demostrarlo**, de menor a mayor:

| Proyecto                               | Qué es                                                                                                                | Sirve para                                       |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| [`vue-concepts-lab`](vue-concepts-lab) | 14 miniproyectos, uno por concepto clave de Vue 3: demo en vivo, explicación, errores comunes, tests y README         | Aprender y mostrar dominio concepto por concepto |
| [`taskflow`](taskflow)                 | Tablero Kanban completo que integra todos los conceptos y suma arquitectura por features, accesibilidad e integración | Mostrar cómo se construye una aplicación real    |

Los dos usan **Vue 3.5 · TypeScript estricto · Vite 7 · Pinia 3 · Vue Router 4 · Vitest 3 · ESLint 9 · Prettier**, y ninguno necesita backend.

## Por dónde empezar

1. **`vue-concepts-lab`**: recorré los conceptos en orden (el README del laboratorio tiene una «ruta de estudio sugerida»). Cada carpeta se estudia sola: demo, explicación, código y tests.
2. **`taskflow`**: abrí [`taskflow/docs/study-path.md`](taskflow/docs/study-path.md). Es una ruta de lectura por capas, con ejercicios para romper el código a propósito y preguntas de entrevista con la respuesta señalada en el código.
3. Para ver cómo se conectan los dos: [`taskflow/docs/concept-map.md`](taskflow/docs/concept-map.md) lleva cada concepto del laboratorio al archivo de TaskFlow donde se usa de verdad.

## Cómo correrlos

Requisitos: Node `^20.19.0` o `>=22.12.0`.

```bash
cd vue-concepts-lab && npm install && npm run dev    # http://localhost:5173
cd taskflow         && npm install && npm run dev    # http://localhost:5173
```

Los dos proyectos tienen los mismos scripts: `dev`, `build`, `preview`, `test`, `type-check`, `lint` / `lint:check` y `format` / `format:check`.

## Estado verificado

Los dos proyectos se verificaron con las herramientas reales (Node 24, `npm ci`): `type-check`, `lint:check`, `format:check`, `test` y `build` pasan en ambos. `vue-concepts-lab`: 16 archivos / 134 tests. `taskflow`: 27 archivos / 267 tests. El CI repite esta misma verificación en cada push.

## Lo que se verifica automáticamente

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) corre, **para cada proyecto**: ESLint · Prettier · `vue-tsc` · Vitest · build de producción. [`.github/dependabot.yml`](.github/dependabot.yml) propone las actualizaciones de dependencias y de las Actions.

Después del primer `npm install` en cada proyecto, **commiteá el `package-lock.json`**: así el CI instala con `npm ci` (reproducible) y cachea las dependencias.

## Cómo publicarlo

- **Un repositorio** con las dos carpetas (es lo que el workflow espera). Pineá el repo y escribí en la descripción qué demuestra cada proyecto.
- **Demo en línea**: `npm run build` en cada proyecto y subí `dist/` a un hosting estático (Netlify, Vercel, Cloudflare Pages, GitHub Pages). Con los mocks activos (el valor por defecto) TaskFlow no necesita backend. Ambas apps necesitan _SPA fallback_; los detalles están en la sección «Deploy» de [`taskflow/README.md`](taskflow/README.md#deploy).
- **Capturas o un GIF corto** en el README de TaskFlow: arrastrar una tarjeta y el caso «las escrituras fallan» (la tarjeta vuelve a su lugar) cuentan más que cualquier descripción.
- Si preferís **un repo por proyecto**, copiá `.github/workflows/ci.yml` a cada uno y quitá la matriz y el `working-directory`.
