import path from 'node:path';
import js from '@eslint/js';
import globals from 'globals';
import tailwind from 'eslint-plugin-tailwindcss';
import tseslint from 'typescript-eslint';
import { architectureContractPlugin } from './eslint-rules/architecture-contract.ts';
import { errorContractPlugin } from './eslint-rules/error-contract.ts';

export default [
  {
    ignores: ['node_modules/**', 'dist/**', 'error-logs/**', '*.db', '*.db-*', 'data/*.db*']
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  tailwind.configs.recommended,
  {
    settings: {
      tailwindcss: {
        config: path.resolve('src/style.css')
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
      'error-contract': errorContractPlugin,
      architecture: architectureContractPlugin
    },
    rules: {
      'error-contract/no-dual-channel-error': 'error',
      'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }],
      'max-depth': ['error', 4],
      complexity: ['error', 12],
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always'],
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'tailwindcss/no-custom-classname': 'off',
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
    files: ['src/client/App.tsx', 'src/client/features/**/*.{ts,tsx}'],
    ignores: ['src/client/features/**/use*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.name='useEffect']",
          message: 'Không dùng useEffect trong UI/feature component. Hãy đặt logic đồng bộ vào src/client/core/ hoặc hook use*.ts.'
        },
        {
          selector: "CallExpression[callee.name='fetch']",
          message: 'Không gọi fetch() trực tiếp trong UI/feature. Hãy gọi qua src/client/core/apiClient.ts.'
        },
        {
          selector: "Identifier[name='localStorage']",
          message: 'Không truy cập localStorage trong feature. Hãy quản lý phiên ở src/client/core/authStore.ts hoặc SQLite API.'
        }
      ]
    }
  },
  {
    files: ['src/client/features/**/*.tsx'],
    rules: {
      'error-contract/no-try-catch-in-features': 'error'
    }
  },
  {
    files: ['src/server/repositories/**/*.ts'],
    rules: {
      'architecture/no-inline-db-prepare': 'error',
      'architecture/no-cross-module-sql-join': 'error'
    }
  }
];
