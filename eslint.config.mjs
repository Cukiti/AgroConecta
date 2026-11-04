import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores([
    '**/node_modules/**',
    '**/.next/**',
    '**/dist/**',
    '**/generated/**',
    '.local/**',
    'apps/web/next-env.d.ts',
  ]),
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    extends: nextVitals,
    settings: { next: { rootDir: 'apps/web/' } },
  },
  ...tseslint.configs.recommended.map((config) => ({
    ...config,
    files: ['apps/**/*.{ts,tsx}', 'packages/**/*.{ts,tsx}'],
  })),
]);
