import { defineConfig } from 'vitest/config';

/**
 * Vitest 設定
 * 実行エンジン（src/engine）の純粋な TypeScript ロジックを高速にテストする
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
