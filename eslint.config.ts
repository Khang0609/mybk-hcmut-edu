import path from 'node:path';
import js from '@eslint/js';
import globals from 'globals';
import tailwind from 'eslint-plugin-tailwindcss';
import tseslint from 'typescript-eslint';
import { errorContractPlugin } from './eslint-rules/error-contract.ts';

export default [
  {
    ignores: ['node_modules/**', 'dist/**', 'error-logs/**', '*.db', '*.db-*']
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  tailwind.configs.recommended,
  {
    settings: {
      tailwindcss: {
        config: path.resolve('src/client/index.css')
      }
    },
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node
      }
    },
    plugins: {
      'error-contract': errorContractPlugin
    },
    rules: {
      'error-contract/no-dual-channel-error': 'error',
      'max-lines': ['warn', { max: 300, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['warn', { max: 60, skipBlankLines: true, skipComments: true }],
      'max-depth': ['warn', 4],
      'complexity': ['warn', 12],
      'no-var': 'error',
      'prefer-const': 'error',
      'eqeqeq': ['error', 'always'],
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'tailwindcss/no-custom-classname': 'off',
      'tailwindcss/no-unnecessary-arbitrary-value': 'error',
      'tailwindcss/enforces-shorthand': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.name='useEffect']",
          message: 'Cấm dùng useEffect. Hãy dùng useSyncExternalStore hoặc xử lý trong event/store.'
        }
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'document',
          property: 'write',
          message: 'Tránh dùng document.write() (API cũ, chặn render).'
        }
      ]
    }
  },
  {
    files: ['src/client/features/**/*.{ts,tsx}'],
    plugins: {
      'error-contract': errorContractPlugin
    },
    rules: {
      'error-contract/no-try-catch-in-features': 'warn'
    }
  }
];
