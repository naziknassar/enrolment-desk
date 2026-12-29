import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import vue from 'eslint-plugin-vue'

export default defineConfigWithVueTs(
  {
    ignores: ['**/dist', '**/dist-e2e', '.data', '**/.nuxt', '**/.output', 'test-results', 'playwright-report'],
  },
  vue.configs['flat/essential'],
  vueTsConfigs.recommended,
  {
    rules: {
      'no-console': 'error',
      // Express recognises an error handler by its four arguments, used or not.
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  // Nuxt takes route names from file names.
  { files: ['apply/app/**/*.vue'], rules: { 'vue/multi-word-component-names': 'off' } },
)
