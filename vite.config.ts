import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { podarAstryx } from './vite.podar-css';

export default defineConfig({
  plugins: [react(), podarAstryx()],
  test: {
    environment: 'node',
    // O app trabalha no fuso do hospital; a Vercel roda os testes em UTC.
    env: { TZ: 'America/Sao_Paulo' },
    include: ['src/**/*.test.ts'],
  },
});
