import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string;
};

/** Yayınlanan sürümün hangi commit'ten derlendiğini arayüzde göstermek için. */
function commitKimligi(): string {
  const fromEnv = process.env.KALKIS_COMMIT;
  if (fromEnv) return fromEnv.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return 'yerel';
  }
}

// Birim testleri her makinede (CI sunucusu UTC'dedir) aynı saat diliminde çalışsın.
if (process.env.VITEST) process.env.TZ = 'Europe/Istanbul';

export default defineConfig({
  // Göreli taban: aynı derleme hem GitHub Pages alt yolunda hem yerelde çalışır.
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __COMMIT__: JSON.stringify(commitKimligi()),
  },
  build: {
    target: 'es2022',
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.test.ts',
        // Arayüz katmanı uçtan uca (kabul) testleriyle doğrulanır; birim kapsamı saf mantığı ölçer.
        'src/**/view.ts',
        'src/**/*.view.ts',
        'src/main.ts',
        'src/app/**',
        'src/core/dom.ts',
        'src/core/icons.ts',
        'src/ui/**',
        'src/env.d.ts',
      ],
      reporter: ['text', 'html', 'json-summary'],
      thresholds: {
        lines: 90,
        functions: 90,
        branches: 85,
        statements: 90,
      },
    },
  },
});
