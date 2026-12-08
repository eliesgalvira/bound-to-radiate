import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import prettierConfig from 'eslint-config-prettier'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

const importExtensionsRule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Enforce .ts/.tsx extensions for local imports and extensionless package imports',
    },
    messages: {
      localRequiresExtension:
        "Local imports must use .ts or .tsx extensions. Change '{{source}}' to include the source extension.",
      localNoJs:
        "Local imports must use .ts or .tsx extensions, not .js/.jsx. Change '{{source}}' to '{{fixed}}'.",
      packageNoExtension:
        "Package imports must not have an extension. Change '{{source}}' to '{{fixed}}'.",
    },
    schema: [],
  },
  create(context) {
    function checkImportSource(node, source) {
      if (!source || typeof source !== 'string') {
        return
      }

      const isLocal =
        source.startsWith('./') ||
        source.startsWith('../') ||
        source.startsWith('@/')
      const isAsset =
        source.endsWith('.css') ||
        source.endsWith('.svg') ||
        source.endsWith('.png') ||
        source.endsWith('.jpg') ||
        source.endsWith('.jpeg') ||
        source.endsWith('.webp') ||
        source.endsWith('.json') ||
        source.includes('?')

      if (isLocal) {
        if (isAsset) {
          return
        }

        if (source.endsWith('.js') || source.endsWith('.jsx')) {
          const fixed = source.replace(
            /\.jsx?$/,
            source.endsWith('.jsx') ? '.tsx' : '.ts',
          )
          context.report({
            node,
            messageId: 'localNoJs',
            data: { source, fixed },
          })
          return
        }

        if (!source.endsWith('.ts') && !source.endsWith('.tsx')) {
          context.report({
            node,
            messageId: 'localRequiresExtension',
            data: { source },
          })
        }
        return
      }

      if (
        source.endsWith('.ts') ||
        source.endsWith('.tsx') ||
        source.endsWith('.js') ||
        source.endsWith('.jsx')
      ) {
        const fixed = source.replace(/\.(tsx?|jsx?)$/, '')
        context.report({
          node,
          messageId: 'packageNoExtension',
          data: { source, fixed },
        })
      }
    }

    return {
      ExportAllDeclaration(node) {
        checkImportSource(node, node.source?.value)
      },
      ExportNamedDeclaration(node) {
        if (node.source) {
          checkImportSource(node, node.source.value)
        }
      },
      ImportDeclaration(node) {
        checkImportSource(node, node.source?.value)
      },
      ImportExpression(node) {
        if (node.source?.type === 'Literal') {
          checkImportSource(node, node.source.value)
        }
      },
    }
  },
}

const noLocalStorageRule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow localStorage usage',
    },
    messages: {
      noLocalStorage:
        'Do not use localStorage. Prefer typed persistence boundaries or React state for UI-only state.',
    },
    schema: [],
  },
  create(context) {
    return {
      Identifier(node) {
        if (node.name !== 'localStorage') {
          return
        }

        if (
          node.parent.type === 'MemberExpression' &&
          node.parent.property === node
        ) {
          const obj = node.parent.object
          if (
            obj.type === 'Identifier' &&
            (obj.name === 'window' || obj.name === 'globalThis')
          ) {
            context.report({ node: node.parent, messageId: 'noLocalStorage' })
          }
          return
        }

        context.report({ node, messageId: 'noLocalStorage' })
      },
    }
  },
}

const noVoidExpressionRule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow void expressions',
    },
    messages: {
      noVoidExpression:
        "'void {{expression}}' evaluates an expression and discards it. Remove it or use the value.",
    },
    schema: [],
  },
  create(context) {
    return {
      UnaryExpression(node) {
        if (node.operator === 'void') {
          context.report({
            node,
            messageId: 'noVoidExpression',
            data: {
              expression: context.sourceCode.getText(node.argument),
            },
          })
        }
      },
    }
  },
}

const localPlugin = {
  rules: {
    'import-extensions': importExtensionsRule,
    'no-localstorage': noLocalStorageRule,
    'no-void-expression': noVoidExpressionRule,
  },
}

export default defineConfig([
  globalIgnores([
    'dist/**',
    'node_modules/**',
    'scripts/**',
    'coverage/**',
    '*.gen.ts',
    '*.gen.tsx',
  ]),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      local: localPlugin,
    },
    rules: {
      'local/import-extensions': 'error',
      'local/no-localstorage': 'error',
      'local/no-void-expression': 'error',

      '@typescript-eslint/consistent-type-assertions': [
        'error',
        { assertionStyle: 'never' },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { fixStyle: 'separate-type-imports', prefer: 'type-imports' },
      ],
      '@typescript-eslint/no-empty-object-type': 'off',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-namespace': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-console': 'error',
      'no-fallthrough': 'off',
      'no-redeclare': 'off',
      'no-undef': 'off',
      'no-unused-vars': 'off',
      'object-shorthand': 'error',
      'prefer-const': 'error',
      'react-refresh/only-export-components': [
        'error',
        { allowConstantExport: true },
      ],
      'require-yield': 'off',
    },
  },
  prettierConfig,
])
