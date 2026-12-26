import { globalIgnores } from 'eslint/config'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import pluginVue from 'eslint-plugin-vue'
import pluginVitest from '@vitest/eslint-plugin'
import skipFormatting from '@vue/eslint-config-prettier/skip-formatting'

export default defineConfigWithVueTs(
  {
    name: 'app/files-to-lint',
    files: ['**/*.{ts,mts,tsx,vue}'],
  },

  globalIgnores(['**/dist/**', '**/dist-ssr/**', '**/coverage/**']),

  pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,

  {
    ...pluginVitest.configs.recommended,
    files: ['src/**/*.spec.ts'],
  },

  {
    name: 'app/vue-rules',
    rules: {
      'vue/block-order': ['error', { order: ['script', 'template', 'style'] }],
      'vue/block-lang': ['error', { script: { lang: 'ts' } }],
      'vue/component-api-style': ['error', ['script-setup']],
      'vue/no-v-html': 'error',
      'vue/multi-word-component-names': 'error',
    },
  },

  {
    name: 'app/architecture-boundaries',
    files: ['src/core/**/*.ts', 'src/shared/**/*.{ts,vue}'],
    rules: {
      // `core` y `shared` no conocen a las features: la dependencia va siempre hacia adentro.
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/features/*', '@/app/*', '@/mocks/*'],
              message:
                'core/shared no pueden importar de features, app ni mocks (ver docs/architecture.md).',
            },
          ],
        },
      ],
    },
  },

  {
    name: 'app/feature-boundaries',
    files: ['src/features/**/*.{ts,vue}'],
    ignores: ['src/features/**/*.spec.ts'],
    rules: {
      // Una feature es un módulo cerrado: no conoce la app que la monta, ni los mocks, ni los
      // detalles internos de otra feature (solo su `index.ts`). Dentro de la propia feature se
      // usan imports relativos, así que `@/features/<x>/<y>` nunca es legítimo acá.
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/app', '@/app/*'],
              message:
                'Las features no pueden depender de la capa app (la dependencia va hacia adentro).',
            },
            {
              group: ['@/mocks', '@/mocks/*'],
              message: 'Las features hablan con el cliente HTTP, no con los mocks.',
            },
            {
              group: ['@/features/*/*'],
              message: 'Importá otra feature solo por su API pública: «@/features/<nombre>».',
            },
          ],
        },
      ],
    },
  },

  skipFormatting,
)
