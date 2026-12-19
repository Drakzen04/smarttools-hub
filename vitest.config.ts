import {defineConfig} from 'vitest/config';
import {resolve} from 'node:path';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
    reporters: 'default',
    server: {
      deps: {
        // Process next-intl through Vite's pipeline so that the
        // 'next/navigation' alias below also applies to its internal
        // imports (Next.js-internal module, resolved by the bundler
        // in the app, stubbed here for Node tests).
        inline: ['next-intl']
      }
    }
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      'next/navigation': resolve(__dirname, 'tests/stubs/next-navigation.ts')
    }
  }
});
