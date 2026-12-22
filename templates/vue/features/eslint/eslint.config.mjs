import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import vue from 'eslint-plugin-vue'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig(
  globalIgnores(['dist/**', 'coverage/**', 'typings/**', '.husky/_/**']),
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx,mts,vue}'],
    extends: [tseslint.configs.recommended],
  },
  vue.configs['flat/essential'],
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
  },
  {
    files: ['src/pages/**/index.vue'],
    rules: { 'vue/multi-word-component-names': ['error', { ignores: ['index'] }] },
  },
  {
    files: ['src/**'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['*.config.*', '*.cjs', 'scripts/**', '.husky/*.mjs'],
    languageOptions: { globals: globals.node },
  },
)
