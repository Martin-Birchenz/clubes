import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // Los contextos exportan su hook junto al Provider (patrón habitual)
      'react-refresh/only-export-components': [
        'error',
        { allowExportNames: ['useAuth', 'useTenant'] },
      ],
      // Patrón "cargar datos al montar" usado en todo el panel: se deja como
      // aviso hasta migrar a un data-fetcher (TanStack Query) en el Bloque 2.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
])
