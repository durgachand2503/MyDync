import js from '@eslint/js';
import babelParser from '@babel/eslint-parser';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

const FEATURES = [
  'auth',
  'home',
  'tasks',
  'habits',
  'finance',
  'wellness',
  'diary',
  'calendar',
  'themes',
  'settings',
];

// Enforce feature encapsulation: no importing into another feature's internals.
const featureBoundaryConfigs = FEATURES.map((current) => {
  const forbidden = FEATURES.filter((other) => other !== current).map((other) => ({
    group: [`@/features/${other}/*`, `**/features/${other}/*`],
    message: `Import from "@/features/${other}" public index.ts instead of its internals.`,
  }));

  return {
    files: [`src/features/${current}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': ['error', { patterns: forbidden }],
    },
  };
});

export default [
  { ignores: ['dist', 'android', 'ios-widgets', 'supabase', 'node_modules'] },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      parser: babelParser,
      parserOptions: {
        requireConfigFile: false,
        ecmaVersion: 'latest',
        sourceType: 'module',
        babelOptions: {
          presets: [
            ['@babel/preset-react', { runtime: 'automatic' }],
            '@babel/preset-typescript',
          ],
        },
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...js.configs.recommended.rules,
      // TypeScript handles undefined identifiers, globals, and unused types accurately.
      'no-undef': 'off',
      'no-unused-vars': 'off',
      'no-redeclare': 'off',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      'no-restricted-imports': [
        'error',
        {
          patterns: FEATURES.map((f) => ({
            group: [`@/features/${f}/*`],
            message: `Import from "@/features/${f}" public index.ts instead of its internals.`,
          })),
        },
      ],
    },
  },
  ...featureBoundaryConfigs,
];
