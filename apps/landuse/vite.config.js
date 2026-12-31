import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import commonjs from 'vite-plugin-commonjs';
import path from 'path';
import { fileURLToPath } from 'url';
import { LANDUSE_BASE_PATH } from './constants.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(__dirname, '../..');


export default defineConfig({
  root: __dirname,
  base: LANDUSE_BASE_PATH,
  plugins: [
    react(),
    commonjs(),
  ],
  build: {
    target: 'baseline-widely-available',
    outDir: path.resolve(workspaceRoot, 'dist/maankayttosopimukset'),
    emptyOutDir: false,
    rolldownOptions: {
      output: {
        format: 'es',
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@shared': path.resolve(workspaceRoot, 'shared'),
    },
  },
  define: {
    global: {},
  },
  optimizeDeps: {
    rolldownOptions: {
      moduleTypes: {
        '.js': 'jsx',
      },
    },
  },
  server: {
    port: 3000,
    sourcemap: true,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    css: true,
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@shared': path.resolve(workspaceRoot, 'shared'),
    },
  },
});
